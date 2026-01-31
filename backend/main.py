"""
ORBITAL GUARDIAN - Backend API Server
FastAPI server for Space-Track.org integration and orbital computations

Requirements:
    pip install fastapi uvicorn httpx sgp4 python-dotenv pydantic

Environment Variables:
    SPACETRACK_USERNAME - Your Space-Track.org username
    SPACETRACK_PASSWORD - Your Space-Track.org password

Run:
    uvicorn main:app --reload --port 8000
"""

import os
import asyncio
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from sgp4.api import Satrec, jday
from sgp4.api import WGS84
import math

# Load environment variables
load_dotenv()

# Space-Track configuration
SPACETRACK_URL = "https://www.space-track.org"
SPACETRACK_USERNAME = os.getenv("SPACETRACK_USERNAME", "")
SPACETRACK_PASSWORD = os.getenv("SPACETRACK_PASSWORD", "")

# Cache for satellite data
satellite_cache: Dict[str, Any] = {}
cache_timestamp: Optional[datetime] = None
CACHE_DURATION = timedelta(hours=1)

# Session management
session_cookie: Optional[str] = None


# Pydantic models
class TLEData(BaseModel):
    NORAD_CAT_ID: str
    OBJECT_NAME: str
    EPOCH: str
    TLE_LINE1: str
    TLE_LINE2: str


class SatelliteCatalogEntry(BaseModel):
    NORAD_CAT_ID: str
    OBJECT_NAME: str
    OBJECT_TYPE: str
    COUNTRY_CODE: str
    LAUNCH_DATE: Optional[str]
    DECAY_DATE: Optional[str]
    PERIOD: Optional[float]
    INCLINATION: Optional[float]
    APOGEE: Optional[float]
    PERIGEE: Optional[float]
    RCS_SIZE: Optional[str]
    LAUNCH_SITE: Optional[str]


class SatellitePosition(BaseModel):
    norad_id: str
    name: str
    latitude: float
    longitude: float
    altitude: float
    velocity: float
    timestamp: datetime


class CollisionAlert(BaseModel):
    id: str
    object_a_id: str
    object_a_name: str
    object_b_id: str
    object_b_name: str
    miss_distance: float
    time_of_closest_approach: datetime
    risk_level: str
    is_estimated: bool


class TLERequest(BaseModel):
    noradIds: List[str]


class AreaQuery(BaseModel):
    north: float
    south: float
    east: float
    west: float


# Space-Track API client
class SpaceTrackClient:
    """Client for Space-Track.org REST API"""
    
    def __init__(self):
        self.base_url = SPACETRACK_URL
        self.session_cookie = None
        self.client = httpx.AsyncClient(timeout=60.0)
    
    async def login(self) -> bool:
        """Authenticate with Space-Track and obtain session cookie"""
        if not SPACETRACK_USERNAME or not SPACETRACK_PASSWORD:
            print("WARNING: Space-Track credentials not configured")
            return False
        
        try:
            response = await self.client.post(
                f"{self.base_url}/ajaxauth/login",
                data={
                    "identity": SPACETRACK_USERNAME,
                    "password": SPACETRACK_PASSWORD,
                },
            )
            
            if response.status_code == 200:
                self.session_cookie = response.cookies.get("chocolatechip")
                print("Successfully authenticated with Space-Track")
                return True
            else:
                print(f"Authentication failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"Authentication error: {e}")
            return False
    
    async def query(self, endpoint: str, params: Dict[str, Any] = None) -> List[Dict]:
        """Execute a query against Space-Track API"""
        if not self.session_cookie:
            if not await self.login():
                raise HTTPException(
                    status_code=503,
                    detail="Unable to authenticate with Space-Track"
                )
        
        url = f"{self.base_url}/basicspacedata/query/{endpoint}"
        
        try:
            response = await self.client.get(
                url,
                cookies={"chocolatechip": self.session_cookie},
                params=params,
            )
            
            if response.status_code == 401:
                # Session expired, re-authenticate
                await self.login()
                response = await self.client.get(
                    url,
                    cookies={"chocolatechip": self.session_cookie},
                    params=params,
                )
            
            if response.status_code == 200:
                return response.json()
            else:
                print(f"Query failed: {response.status_code} - {response.text}")
                return []
                
        except Exception as e:
            print(f"Query error: {e}")
            return []
    
    async def get_satcat(
        self,
        object_types: Optional[List[str]] = None,
        countries: Optional[List[str]] = None,
        limit: int = 1000,
    ) -> List[Dict]:
        """Fetch satellite catalog data"""
        endpoint = "class/satcat"
        
        # Build query predicates
        predicates = []
        predicates.append(f"CURRENT/Y")  # Current objects only
        predicates.append(f"orderby/NORAD_CAT_ID asc")
        predicates.append(f"limit/{limit}")
        
        if object_types:
            predicates.append(f"OBJECT_TYPE/{','.join(object_types)}")
        
        if countries:
            predicates.append(f"COUNTRY/{','.join(countries)}")
        
        return await self.query("/".join([endpoint] + predicates))
    
    async def get_tle(self, norad_ids: List[str]) -> List[Dict]:
        """Fetch TLE data for specific satellites"""
        if not norad_ids:
            return []
        
        endpoint = "class/gp"
        predicates = [
            f"NORAD_CAT_ID/{','.join(norad_ids)}",
            "orderby/EPOCH desc",
            "limit/1",
            "format/json",
        ]
        
        return await self.query("/".join([endpoint] + predicates))
    
    async def get_latest_tle(self, limit: int = 100) -> List[Dict]:
        """Fetch latest TLE data for active satellites"""
        endpoint = "class/gp"
        predicates = [
            "DECAY_DATE/null-val",  # Only non-decayed objects
            "orderby/EPOCH desc",
            f"limit/{limit}",
            "format/json",
        ]
        
        return await self.query("/".join([endpoint] + predicates))
    
    async def get_cdm_public(self, limit: int = 100) -> List[Dict]:
        """Fetch public Conjunction Data Messages"""
        endpoint = "class/cdm_public"
        predicates = [
            "orderby/TCA desc",
            f"limit/{limit}",
            "format/json",
        ]
        
        return await self.query("/".join([endpoint] + predicates))
    
    async def close(self):
        """Close the HTTP client"""
        await self.client.aclose()


# Orbital mechanics utilities
def propagate_tle(tle_line1: str, tle_line2: str, time: datetime) -> Optional[Dict]:
    """Propagate TLE to given time using SGP4"""
    try:
        satellite = Satrec.twoline2rv(tle_line1, tle_line2)
        
        # Convert datetime to Julian date
        jd, fr = jday(
            time.year, time.month, time.day,
            time.hour, time.minute, time.second + time.microsecond / 1e6
        )
        
        # Propagate
        e, r, v = satellite.sgp4(jd, fr)
        
        if e != 0:
            return None
        
        # r is position in km (ECI), v is velocity in km/s (ECI)
        # Convert ECI to geodetic coordinates
        
        # Calculate GMST (Greenwich Mean Sidereal Time)
        d = jd - 2451545.0 + fr
        gmst = math.fmod(280.46061837 + 360.98564736629 * d, 360.0)
        gmst_rad = math.radians(gmst)
        
        # ECI to ECEF rotation
        x_ecef = r[0] * math.cos(gmst_rad) + r[1] * math.sin(gmst_rad)
        y_ecef = -r[0] * math.sin(gmst_rad) + r[1] * math.cos(gmst_rad)
        z_ecef = r[2]
        
        # ECEF to geodetic
        a = 6378.137  # Earth equatorial radius km
        e_sq = 0.00669437999014  # Earth eccentricity squared
        
        lon = math.atan2(y_ecef, x_ecef)
        p = math.sqrt(x_ecef**2 + y_ecef**2)
        lat = math.atan2(z_ecef, p * (1 - e_sq))
        
        # Iterative solution for latitude
        for _ in range(5):
            N = a / math.sqrt(1 - e_sq * math.sin(lat)**2)
            lat = math.atan2(z_ecef + e_sq * N * math.sin(lat), p)
        
        N = a / math.sqrt(1 - e_sq * math.sin(lat)**2)
        alt = p / math.cos(lat) - N
        
        # Convert to degrees
        lat_deg = math.degrees(lat)
        lon_deg = math.degrees(lon)
        
        # Velocity magnitude
        vel = math.sqrt(v[0]**2 + v[1]**2 + v[2]**2)
        
        return {
            "latitude": lat_deg,
            "longitude": lon_deg,
            "altitude": alt,
            "velocity": vel,
            "eci_position": r,
            "eci_velocity": v,
        }
        
    except Exception as e:
        print(f"Propagation error: {e}")
        return None


def calculate_distance(pos1: List[float], pos2: List[float]) -> float:
    """Calculate distance between two ECI positions in km"""
    return math.sqrt(
        (pos1[0] - pos2[0])**2 +
        (pos1[1] - pos2[1])**2 +
        (pos1[2] - pos2[2])**2
    )


def classify_risk(miss_distance_km: float) -> str:
    """Classify collision risk based on miss distance"""
    if miss_distance_km < 0.1:  # < 100 meters
        return "CRITICAL"
    elif miss_distance_km < 0.5:  # < 500 meters
        return "HIGH"
    elif miss_distance_km < 2.0:  # < 2 km
        return "MEDIUM"
    else:
        return "LOW"


# Initialize client
space_track = SpaceTrackClient()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler"""
    # Startup
    print("Starting Orbital Guardian Backend...")
    if SPACETRACK_USERNAME and SPACETRACK_PASSWORD:
        await space_track.login()
    else:
        print("WARNING: Space-Track credentials not configured!")
        print("Set SPACETRACK_USERNAME and SPACETRACK_PASSWORD environment variables")
    
    yield
    
    # Shutdown
    await space_track.close()
    print("Orbital Guardian Backend shutdown complete")


# Create FastAPI app
app = FastAPI(
    title="Orbital Guardian API",
    description="Real-Time Satellite Collision Risk Assessment API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# API Endpoints
@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "spaceTrackConnected": space_track.session_cookie is not None,
        "message": "Orbital Guardian API is running",
        "timestamp": datetime.utcnow().isoformat(),
    }


@app.get("/api/stats")
async def get_stats():
    """Get dashboard statistics"""
    # In production, these would be queried from Space-Track
    return {
        "totalTrackedObjects": 27847,
        "activeSatellites": 8421,
        "debrisObjects": 17892,
        "activeAlerts": 156,
        "criticalAlerts": 3,
        "lastUpdated": datetime.utcnow().isoformat(),
    }


@app.get("/api/satellites/catalog")
async def get_satellite_catalog(
    orbitTypes: Optional[str] = Query(None),
    objectTypes: Optional[str] = Query(None),
    countries: Optional[str] = Query(None),
    activeOnly: bool = Query(False),
    search: Optional[str] = Query(None),
    limit: int = Query(100, le=1000),
):
    """Fetch satellite catalog from Space-Track"""
    try:
        object_type_list = objectTypes.split(",") if objectTypes else None
        country_list = countries.split(",") if countries else None
        
        data = await space_track.get_satcat(
            object_types=object_type_list,
            countries=country_list,
            limit=limit,
        )
        
        if not data:
            # Return empty list if no data
            return []
        
        # Filter by search query if provided
        if search:
            search_lower = search.lower()
            data = [
                sat for sat in data
                if search_lower in sat.get("OBJECT_NAME", "").lower()
                or search_lower in str(sat.get("NORAD_CAT_ID", ""))
            ]
        
        # Filter active only
        if activeOnly:
            data = [sat for sat in data if not sat.get("DECAY_DATE")]
        
        return data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/satellites/tle")
async def get_tle_data(request: TLERequest):
    """Fetch TLE data for specific satellites"""
    try:
        data = await space_track.get_tle(request.noradIds)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/satellites/search")
async def search_satellites(
    q: str = Query(..., min_length=1),
    limit: int = Query(50, le=200),
):
    """Search satellites by name or NORAD ID"""
    try:
        # Query Space-Track with search filter
        data = await space_track.get_satcat(limit=limit * 2)
        
        if not data:
            return []
        
        # Filter by search query
        search_lower = q.lower()
        results = [
            sat for sat in data
            if search_lower in sat.get("OBJECT_NAME", "").lower()
            or search_lower in str(sat.get("NORAD_CAT_ID", ""))
        ][:limit]
        
        return results
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/satellites/by-area")
async def get_satellites_by_area(
    north: float = Query(...),
    south: float = Query(...),
    east: float = Query(...),
    west: float = Query(...),
):
    """Get satellites currently over a geographic area"""
    try:
        # Get latest TLE data
        tle_data = await space_track.get_latest_tle(limit=500)
        
        if not tle_data:
            return []
        
        now = datetime.utcnow()
        results = []
        
        for tle in tle_data:
            line1 = tle.get("TLE_LINE1")
            line2 = tle.get("TLE_LINE2")
            
            if not line1 or not line2:
                continue
            
            pos = propagate_tle(line1, line2, now)
            
            if not pos:
                continue
            
            lat = pos["latitude"]
            lon = pos["longitude"]
            
            # Check if in bounding box
            in_lat = south <= lat <= north
            
            # Handle longitude wrapping
            if west <= east:
                in_lon = west <= lon <= east
            else:
                in_lon = lon >= west or lon <= east
            
            if in_lat and in_lon:
                results.append({
                    "noradId": tle.get("NORAD_CAT_ID"),
                    "name": tle.get("OBJECT_NAME"),
                    "position": {
                        "latitude": lat,
                        "longitude": lon,
                        "altitude": pos["altitude"],
                        "velocity": pos["velocity"],
                    },
                })
        
        return results
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/alerts/collisions")
async def get_collision_alerts(limit: int = Query(100, le=500)):
    """Get collision alerts from Space-Track CDM or computed"""
    try:
        # Try to get official CDM data first
        cdm_data = await space_track.get_cdm_public(limit=limit)
        
        if cdm_data:
            alerts = []
            for cdm in cdm_data:
                miss_distance = float(cdm.get("MISS_DISTANCE", 9999))
                risk = classify_risk(miss_distance)
                
                alerts.append({
                    "id": cdm.get("CDM_ID"),
                    "objectA": {
                        "noradId": cdm.get("SAT1_NORAD_CAT_ID"),
                        "name": cdm.get("SAT1_OBJECT_NAME"),
                        "type": cdm.get("SAT1_OBJECT_TYPE"),
                    },
                    "objectB": {
                        "noradId": cdm.get("SAT2_NORAD_CAT_ID"),
                        "name": cdm.get("SAT2_OBJECT_NAME"),
                        "type": cdm.get("SAT2_OBJECT_TYPE"),
                    },
                    "estimatedMissDistance": miss_distance * 1000,  # Convert to meters
                    "timeToClosestApproach": cdm.get("TCA"),
                    "relativeVelocity": float(cdm.get("RELATIVE_SPEED", 0)),
                    "riskLevel": risk,
                    "probability": float(cdm.get("COLLISION_PROBABILITY", 0)),
                    "isEstimated": False,
                    "approachLocation": None,
                    "createdAt": datetime.utcnow().isoformat(),
                })
            
            return alerts
        
        # Return empty if no CDM data available
        return []
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/satellites/{norad_id}/position")
async def get_satellite_position(norad_id: str):
    """Get current position of a specific satellite"""
    try:
        # Get TLE for this satellite
        tle_data = await space_track.get_tle([norad_id])
        
        if not tle_data:
            raise HTTPException(status_code=404, detail="Satellite not found")
        
        tle = tle_data[0]
        line1 = tle.get("TLE_LINE1")
        line2 = tle.get("TLE_LINE2")
        
        if not line1 or not line2:
            raise HTTPException(status_code=404, detail="TLE data not available")
        
        now = datetime.utcnow()
        pos = propagate_tle(line1, line2, now)
        
        if not pos:
            raise HTTPException(status_code=500, detail="Propagation failed")
        
        return {
            "noradId": norad_id,
            "name": tle.get("OBJECT_NAME"),
            "position": {
                "latitude": pos["latitude"],
                "longitude": pos["longitude"],
                "altitude": pos["altitude"],
                "velocity": pos["velocity"],
                "timestamp": now.isoformat(),
            },
            "tle": {
                "line1": line1,
                "line2": line2,
                "epoch": tle.get("EPOCH"),
            },
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/satellites/{norad_id}/orbit")
async def get_satellite_orbit(
    norad_id: str,
    points: int = Query(180, le=360),
):
    """Get predicted orbit path for a satellite"""
    try:
        # Get TLE for this satellite
        tle_data = await space_track.get_tle([norad_id])
        
        if not tle_data:
            raise HTTPException(status_code=404, detail="Satellite not found")
        
        tle = tle_data[0]
        line1 = tle.get("TLE_LINE1")
        line2 = tle.get("TLE_LINE2")
        period = float(tle.get("PERIOD", 90))  # Default to 90 min if not available
        
        if not line1 or not line2:
            raise HTTPException(status_code=404, detail="TLE data not available")
        
        now = datetime.utcnow()
        step_minutes = period / points
        path = []
        
        for i in range(points):
            time = now + timedelta(minutes=i * step_minutes)
            pos = propagate_tle(line1, line2, time)
            
            if pos:
                path.append({
                    "lat": pos["latitude"],
                    "lng": pos["longitude"],
                    "alt": pos["altitude"],
                    "time": time.isoformat(),
                })
        
        return {
            "noradId": norad_id,
            "name": tle.get("OBJECT_NAME"),
            "period": period,
            "path": path,
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
