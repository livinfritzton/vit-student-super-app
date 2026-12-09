from fastapi import APIRouter, HTTPException, Query
from typing import Optional

router = APIRouter(prefix="/sports", tags=["Sports & Recreation"])

# Facility counts and names are transcribed from VIT Chennai's published
# sports facilities page. Exact internal block/door locations and live booking
# status are not published in that source and are intentionally not inferred.
SOURCE_URL = "https://chennai.vit.ac.in/campuslife-overview/sports/"
CAMPUS_ADDRESS = "VIT Chennai, Vandalur-Kelambakkam Road, Chennai, Tamil Nadu 600127, India"

FACILITIES = [
    {"id":"athletics-track","sport":"Athletics","facility":"200 m Track & Field with surrounding Futsal Field","category":"Outdoor","count":1,"unit":"track","location":"Outdoor sports area, VIT Chennai campus","location_detail":"VIT lists the track with a surrounding futsal field; no nearby academic block is specified.","source":SOURCE_URL},
    {"id":"badminton-outdoor","sport":"Badminton","facility":"Outdoor Badminton Courts","category":"Outdoor","count":4,"unit":"courts","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Exact court-side location is not specified in the public source.","source":SOURCE_URL},
    {"id":"basketball-outdoor","sport":"Basketball","facility":"Outdoor Basketball Court with floodlights","category":"Outdoor","count":1,"unit":"courts","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Exact court-side location is not specified in the public source.","source":SOURCE_URL},
    {"id":"cricket-ground","sport":"Cricket","facility":"Cricket Ground / Oval","category":"Outdoor","count":1,"unit":"ground","location":"Outdoor sports area, VIT Chennai campus","location_detail":"The campus also lists three cricket practice nets.","source":SOURCE_URL},
    {"id":"cricket-nets","sport":"Cricket","facility":"Cricket Practice Nets","category":"Outdoor","count":3,"unit":"nets","location":"Near the outdoor cricket facilities, VIT Chennai campus","location_detail":"Exact position is not specified in the public source.","source":SOURCE_URL},
    {"id":"handball","sport":"Handball","facility":"Handball Fields","category":"Outdoor","count":2,"unit":"fields","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Exact field location is not specified in the public source.","source":SOURCE_URL},
    {"id":"tennis","sport":"Tennis","facility":"Floodlight Tennis Courts","category":"Outdoor","count":2,"unit":"courts","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Floodlight courts; exact block reference is not published.","source":SOURCE_URL},
    {"id":"throwball","sport":"Throwball","facility":"Throwball Court","category":"Outdoor","count":1,"unit":"court","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Exact court location is not specified in the public source.","source":SOURCE_URL},
    {"id":"volleyball","sport":"Volleyball","facility":"Floodlight Volleyball Courts","category":"Outdoor","count":2,"unit":"courts","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Floodlight courts; exact block reference is not published.","source":SOURCE_URL},
    {"id":"football","sport":"Football","facility":"Football Field","category":"Outdoor","count":1,"unit":"field","location":"Outdoor sports area, VIT Chennai campus","location_detail":"The public listing does not specify the nearest academic block.","source":SOURCE_URL},
    {"id":"futsal","sport":"Futsal","facility":"Futsal Field surrounding the 200 m track","category":"Outdoor","count":1,"unit":"field","location":"Around the 200 m athletics track, VIT Chennai campus","location_detail":"The official sports listing describes a 200 m track with a surrounding futsal field.","source":SOURCE_URL},
    {"id":"hockey","sport":"Hockey","facility":"Hockey Field","category":"Outdoor","count":1,"unit":"field","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Listed in the VIT Chennai sports facilities page.","source":SOURCE_URL},
    {"id":"kabaddi","sport":"Kabaddi","facility":"Kabaddi Courts","category":"Outdoor","count":2,"unit":"courts","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Listed in the current VIT Chennai sports facilities page.","source":SOURCE_URL},
    {"id":"kho-kho","sport":"Kho-Kho","facility":"Kho-Kho Court","category":"Outdoor","count":1,"unit":"court","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Listed in the current VIT Chennai sports facilities page.","source":SOURCE_URL},
    {"id":"tennikoit","sport":"Tennikoit","facility":"Tennikoit Court","category":"Outdoor","count":1,"unit":"court","location":"Outdoor sports area, VIT Chennai campus","location_detail":"Listed in the current VIT Chennai sports facilities page.","source":SOURCE_URL},
    {"id":"badminton-indoor","sport":"Badminton","facility":"Indoor Badminton Courts","category":"Indoor","count":4,"unit":"courts","location":"MG Auditorium multipurpose indoor hall, VIT Chennai","location_detail":"The official sports page identifies the multipurpose hall; confirm current access with Physical Education.","source":SOURCE_URL},
    {"id":"basketball-indoor","sport":"Basketball","facility":"Indoor Basketball Court","category":"Indoor","count":1,"unit":"court","location":"MG Auditorium multipurpose indoor hall, VIT Chennai","location_detail":"Rubberized synthetic court with floodlights, as listed by VIT.","source":SOURCE_URL},
    {"id":"gymkhana-gym","sport":"Gym / Fitness","facility":"Gymnasium","category":"Indoor","count":1,"unit":"gymnasium","location":"Gymkhana Building, VIT Chennai","location_detail":"The current VIT Chennai page lists a fully air-conditioned gymnasium in Gymkhana, second floor.","source":SOURCE_URL},
    {"id":"hostel-gyms","sport":"Gym / Fitness","facility":"Hostel Gymnasiums","category":"Indoor","count":5,"unit":"gyms","location":"Men's and women's hostel facilities, VIT Chennai","location_detail":"The official sports page lists five hostel gymnasium units.","source":SOURCE_URL},
    {"id":"squash","sport":"Squash","facility":"Wooden Squash Court","category":"Indoor","count":1,"unit":"court","location":"Gymkhana / indoor sports facilities, VIT Chennai","location_detail":"Exact floor/room should be confirmed with Physical Education.","source":SOURCE_URL},
    {"id":"billiards","sport":"Billiards","facility":"Billiards Table","category":"Indoor","count":1,"unit":"table","location":"Gymkhana Building, VIT Chennai","location_detail":"Listed among indoor facilities.","source":SOURCE_URL},
    {"id":"snooker","sport":"Snooker","facility":"Snooker Table","category":"Indoor","count":1,"unit":"table","location":"Gymkhana Building, VIT Chennai","location_detail":"Listed among indoor facilities.","source":SOURCE_URL},
    {"id":"climbing","sport":"Rock Climbing","facility":"Rock Climbing Wall","category":"Indoor","count":1,"unit":"wall","location":"Gymkhana Building, VIT Chennai","location_detail":"Listed among indoor facilities.","source":SOURCE_URL},
    {"id":"board-games","sport":"Chess / Carrom / Table Tennis","facility":"Board Games Hall","category":"Indoor","count":7,"unit":"units","location":"Indoor board games facilities, VIT Chennai","location_detail":"The current VIT Chennai sports page lists seven board games hall units; individual game-wise counts are not specified there.","source":SOURCE_URL},
    {"id":"swimming","sport":"Swimming","facility":"Swimming Pool","category":"Aquatics","count":2,"unit":"pools","location":"Separate men's and women's swimming facilities, VIT Chennai","location_detail":"VIT's swimming page describes separate men's and women's pools. Confirm current access and timings with Physical Education.","source":"https://chennai.vit.ac.in/swimming/"},
]

@router.get("")
def list_sports(search: Optional[str] = Query(default=None), category: Optional[str] = Query(default=None)):
    rows = FACILITIES
    if search:
        q = search.casefold().strip()
        rows = [r for r in rows if q in r["sport"].casefold() or q in r["facility"].casefold() or q in r["location"].casefold()]
    if category and category.casefold() != "all":
        rows = [r for r in rows if r["category"].casefold() == category.casefold()]
    return {"campus":"VIT Chennai", "campus_address":CAMPUS_ADDRESS, "source":SOURCE_URL, "verification_status":"Official VIT Chennai facility listing; exact internal locations and live availability are not published", "total":len(rows), "facilities":rows}

@router.get("/{facility_id}")
def get_sport(facility_id: str):
    for row in FACILITIES:
        if row["id"] == facility_id:
            return row
    raise HTTPException(status_code=404, detail="Sports facility not found")
