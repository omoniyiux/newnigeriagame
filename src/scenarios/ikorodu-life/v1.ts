import type { LifeScenarioInput } from "@/domain/life";

/**
 * Scenario: A Week in Ikorodu (v1)
 *
 * You live with your family on Ireti Close, a fictional street in Ikorodu, Lagos. Each weekday
 * you choose where to work: on your street, or across real Lagos (Computer Village in Ikeja,
 * Balogun Market, an office on Victoria Island or in Lekki). Road geometry comes from
 * OpenStreetMap via OSRM (routes.json). Sourced values cite evidence records; everything else is
 * a labelled design assumption or fictional. Research: docs/RESEARCH_WORK_IN_NIGERIA.md and
 * docs/RESEARCH_LAGOS_COMMUTE.md. The Fourth Mainland Bridge is a real proposal, not yet built.
 */

const H = (h: number, m = 0) => h * 60 + m;
const every = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const ILLUSTRATIVE = "Illustrative, chosen for playability. Not a measured value.";
const GAME_MEASURE = "Energy is a game measure for tiredness, not a health claim.";

export const ikoroduLifeV1 = {
  id: "ikorodu-life",
  version: 1,
  title: "A Week in Ikorodu",
  setting: "You live with your mother and younger brother Tunde on Ireti Close, a fictional street in Ikorodu, Lagos. Your mother runs a provisions shop; you help with the household.",
  settingProvenance: "fictional",
  character: {
    description: "You are 24, the eldest child, and good with your hands.",
    skills: {
      phoneRepair: { label: "Phone repair", startingLevel: 2 },
      inverterRepair: { label: "Inverter and solar repair", startingLevel: 0 },
    },
  },
  goal: "Your mother restocks her shop on Saturday. Help by having money saved by Friday night, without burning out.",

  evidence: [
    { id: "lagferry-schedule", title: "Routes and schedules", publisher: "Lagos State Ferry Services (LAGFERRY)", url: "https://lagferry.gov.ng/routes-schedules/", published: "current", accessed: "2026-10-09", geography: "Lagos", claim: "Ikorodu to Five Cowries (Falomo): departures 6:30, 6:40, 8:00 and 8:10 in the morning and 3:30, 3:40, 5:00 and 5:10 in the afternoon; about 50 minutes; fare ₦2,200.", method: "Operator's published timetable.", uncertainty: "Return times from Falomo are not listed separately; services can be cancelled." },
    { id: "lagoscool-ikorodu", title: "Ikorodu to Lagos Island/CMS: BRT, danfo, Bolt", publisher: "Lagos.Cool", url: "https://lagos.cool/pcm/transport/ikorodu-to-cms", published: "2026", accessed: "2026-10-09", geography: "Lagos", claim: "BRT ₦600 to ₦800, 45 to 75 minutes; danfo ₦800 to ₦1,200, 60 to 180 minutes; peak hours 6 to 10 am and 4 to 9 pm.", method: "Editorial travel guide.", uncertainty: "Not an official survey." },
    { id: "faster-ikorodu-vi", title: "How to travel from Ikorodu to Victoria Island", publisher: "Faster.ng", url: "https://www.faster.ng/from-ikorodu-to-victoria-island", published: "2026", accessed: "2026-10-09", geography: "Lagos", claim: "Ikorodu to Victoria Island typically takes 2.5 to 4 hours at peak via Ikorodu Road and the Third Mainland Bridge; leaving before 5:30 am avoids the worst.", method: "Editorial travel guide.", uncertainty: "Not an official survey." },
    { id: "fourth-mainland-bridge", title: "Fourth Mainland Bridge", publisher: "Wikipedia, citing Lagos State Government", url: "https://en.wikipedia.org/wiki/Fourth_Mainland_Bridge", published: "2026", accessed: "2026-10-09", geography: "Lagos", claim: "Proposed 38 km route from Itamaga (Ikorodu) across the lagoon (a 4.5 km bridge) to Langbasa and Ajah; 2 x 4 lanes with provision for a BRT lane; preferred bidder named December 2022; construction not started; completion projected around 2027.", method: "Encyclopedia summary of government announcements.", uncertainty: "Design, tolls and timing may change." },
    { id: "okada-ban-2022", title: "Lagos extends okada ban to four LGAs, five LCDAs", publisher: "ICIR", url: "https://www.icirnigeria.org/lagos-state-government-extends-okada-ban-to-four-lgas-five-lcdas/", published: "2022-08", accessed: "2026-10-09", geography: "Lagos", claim: "Commercial motorcycles banned in Eti-Osa, Ikeja, Surulere, Lagos Island, Lagos Mainland and Apapa (June 2022), extended to Kosofe, Oshodi-Isolo, Somolu and Mushin (September 2022). Ikorodu is not listed.", method: "News report of government announcement.", uncertainty: "Enforcement varies." },
    { id: "osm-osrm", title: "Route geometry and distances", publisher: "OpenStreetMap contributors via OSRM", url: "https://router.project-osrm.org", published: "2026-10-09", accessed: "2026-10-09", geography: "Lagos", claim: "Road distances: Ikorodu Garage to Mile 12 13.8 km; Mile 12 to CMS via Third Mainland Bridge 22.0 km; BRT corridor Ikorodu to CMS 34.7 km; Ajah to Victoria Island 19.5 km.", method: "Shortest-path routing on OpenStreetMap data (ODbL).", uncertainty: "Waypoints chosen by hand to follow the main corridors." },
    { id: "nbs-nlfs-q2-2024", title: "Nigeria Labour Force Survey, Q2 2024", publisher: "National Bureau of Statistics", url: "https://www.nigerianstat.gov.ng/pdfuploads/NLFS_Q2_2024.pdf", published: "2024", accessed: "2026-10-09", geography: "Nigeria", claim: "Informal employment 93.0%; 85.6% of employed are self-employed and 14.4% are employees; unemployment 4.3%; time-related underemployment 9.2%.", method: "Quarterly household survey using ILO labour statistics definitions.", uncertainty: "Latest published NLFS at access date; the one-hour employment criterion understates underemployment." },
    { id: "minimum-wage-2024", title: "National Minimum Wage (Amendment) Act 2024", publisher: "Federal Republic of Nigeria", url: "https://www.minimum-wage.org/international/nigeria", published: "2024-07-29", accessed: "2026-10-09", geography: "Nigeria", claim: "National minimum wage of ₦70,000 per month, unchanged as of 2026.", method: "Statute, as summarised by a wage-tracking site.", uncertainty: "Applies to covered formal employers; compliance varies." },
    { id: "nerc-bands", title: "Electricity tariffs: service bands", publisher: "Nigerian Electricity Regulatory Commission", url: "https://nerc.gov.ng/faq/electricity-tariffs/", published: "current", accessed: "2026-10-09", geography: "Nigeria", claim: "Service bands guarantee a minimum daily supply: A 20 hours, B 16, C 12, D 8, E 4.", method: "Regulator's published framework.", uncertainty: "Actual supply often falls short of band minimums." },
    { id: "payscale-tailor", title: "Tailor, dressmaker or custom sewer salary in Nigeria", publisher: "PayScale", url: "https://payscale.com/research/NG/Job=Tailor,_Dressmaker,_or_Custom_Sewer/Salary", published: "2026", accessed: "2026-10-09", geography: "Nigeria", claim: "Average about ₦120,000 a month.", method: "Self-reported salary submissions.", uncertainty: "Small sample, skewed to employed tailors; self-employed earnings vary widely." },
    { id: "guardian-informal-earnings", title: "How does the average person make a living in Nigeria?", publisher: "The Guardian Nigeria", url: "https://guardian.ng/nigerian/how-does-the-average-person-make-a-living-in-nigeria/", published: "2025", accessed: "2026-10-09", geography: "Nigeria", claim: "Skilled artisans earn roughly ₦80,000 to ₦300,000 a month.", method: "Journalistic explainer.", uncertainty: "Ranges, not survey estimates." },
    { id: "nairametrics-beaches-2026", title: "Most popular beaches in Lagos and cost of access in 2026", publisher: "Nairametrics", url: "https://nairametrics.com/2026/05/23/most-popular-beaches-in-lagos-and-cost-of-access-in-2026/", published: "2026-05-23", accessed: "2026-10-10", geography: "Lagos", claim: "Elegushi Beach gate fee about ₦2,000 for adults; lounges and cabanas cost extra.", method: "Journalistic price round-up.", uncertainty: "Gate fees change and differ on public holidays; private sections charge more." },
    { id: "osm-elegushi", title: "Elegushi Beach Road, Ikate, Lekki Phase I", publisher: "OpenStreetMap contributors via Nominatim", url: "https://nominatim.openstreetmap.org/search?q=Elegushi+Beach+Lagos&format=json", published: "current", accessed: "2026-10-10", geography: "Lagos", claim: "Elegushi Beach Road runs from the Lekki-Epe Expressway (about 6.4327 N, 3.4825 E) south to the beach (about 6.4254 N, 3.4804 E).", method: "Geocoder lookup on OpenStreetMap data (ODbL).", uncertainty: "The beach point is placed at the end of the road." },
    { id: "foodieinlagos-buka", title: "Abula spots in Lagos", publisher: "Foodie in Lagos", url: "https://foodieinlagos.com/abula-spots-in-lagos/", published: "2024", accessed: "2026-10-10", geography: "Lagos", claim: "A plate of amala with meat at a Lagos buka came to about ₦1,600 in 2024.", method: "Food blogger's review of one spot.", uncertainty: "One buka, before 2025 price rises; prices vary widely by spot and meat." },
  ],

  parameters: [
    // You and your week
    { id: "startingMoney", label: "Savings on Monday morning", value: 2_000_000, unit: "kobo", system: "household", provenance: "fictional", note: "Fictional savings." },
    { id: "goalMoney", label: "Savings goal for Friday night", value: 4_000_000, unit: "kobo", system: "household", provenance: "fictional", note: "A fictional family goal." },
    { id: "daysInWeek", label: "Working days", value: 5, unit: "days", system: "household", provenance: "design_assumption", note: "Monday to Friday." },
    { id: "earliestDeparture", label: "Earliest you can leave", value: H(4, 30), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "4:30." },
    { id: "prepMinutes", label: "Time to get ready", value: 30, unit: "minutes", system: "household", provenance: "design_assumption", note: "Wake, bathe, dress." },
    { id: "usualBedtime", label: "Sunday bedtime", value: H(22), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "22:00." },
    { id: "latestBedtime", label: "Latest bedtime", value: H(25, 30), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "1:30 am." },
    { id: "restDayWake", label: "Wake-up on a day at home", value: H(7, 30), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "7:30." },
    { id: "lateGraceMinutes", label: "Grace before you count as late", value: 15, unit: "minutes", system: "employment", provenance: "design_assumption", note: "Late after 8:15." },
    { id: "latePenalty", label: "Office deduction for arriving late", value: 100_000, unit: "kobo", system: "employment", provenance: "design_assumption", note: "₦1,000 per late arrival for employees. Illustrative workplace policy." },
    { id: "dayStart", label: "Working day starts", value: H(8), unit: "clock_minutes", system: "employment", provenance: "design_assumption", note: "8:00." },
    { id: "dayEnd", label: "Working day ends", value: H(17), unit: "clock_minutes", system: "employment", provenance: "design_assumption", note: "17:00." },
    { id: "classStart", label: "Class starts", value: H(8), unit: "clock_minutes", system: "training", provenance: "design_assumption", note: "8:00." },
    { id: "classEnd", label: "Class ends", value: H(12), unit: "clock_minutes", system: "training", provenance: "design_assumption", note: "Half-day sessions." },

    // Energy (game measures)
    { id: "startingEnergy", label: "Energy on Monday", value: 80, unit: "energy", system: "household", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "maxEnergy", label: "Most energy", value: 100, unit: "energy", system: "household", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "exhaustionThreshold", label: "Below this you are too tired to go to work", value: 15, unit: "energy", system: "household", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "sleepRecoveryPerHour", label: "Energy restored per hour of sleep", value: 8, unit: "energy_per_hour", system: "household", provenance: "design_assumption", note: `A hot night without a fan halves it. ${GAME_MEASURE}` },
    { id: "eveningRecoveryPerHour", label: "Energy restored per hour at home in the evening", value: 2, unit: "energy_per_hour", system: "household", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "travelEnergyPerHour", label: "Energy used per hour on the road", value: 6, unit: "energy_per_hour", system: "transport", provenance: "design_assumption", note: `Standing, heat, go-slow. ${GAME_MEASURE}` },
    { id: "workEnergyPerHour", label: "Energy used per hour of work", value: 2, unit: "energy_per_hour", system: "employment", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "studyEnergyPerHour", label: "Energy used per hour of class", value: 2, unit: "energy_per_hour", system: "training", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "waitingRecoveryPerHour", label: "Energy restored per hour waiting out a power cut", value: 2, unit: "energy_per_hour", system: "electricity", provenance: "design_assumption", note: GAME_MEASURE },

    // Electricity
    { id: "workOutageChance", label: "Chance the street feeder fails during work hours", value: 50, unit: "percent", system: "electricity", provenance: "design_assumption", note: "Chosen to make outages frequent in play. Not a measured supply figure.", evidenceRefIds: ["nerc-bands"] },
    { id: "eveningOutageChance", label: "Chance the feeder fails in the evening", value: 60, unit: "percent", system: "electricity", provenance: "design_assumption", note: "Chosen to make outages frequent in play. Not a measured supply figure.", evidenceRefIds: ["nerc-bands"] },
    { id: "outageMinMinutes", label: "Shortest power cut", value: 120, unit: "minutes", system: "electricity", provenance: "design_assumption", note: "Power cuts last two to four hours here." },
    { id: "outageMaxMinutes", label: "Longest power cut", value: 240, unit: "minutes", system: "electricity", provenance: "design_assumption", note: "Power cuts last two to four hours here." },
    { id: "generatorFuelPerHour", label: "Generator fuel per hour at work", value: 60_000, unit: "kobo_per_hour", system: "electricity", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "eveningGeneratorFuel", label: "Generator fuel for an evening at home", value: 120_000, unit: "kobo", system: "electricity", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "weeklyTariff", label: "Weekly electricity tariff", value: 100_000, unit: "kobo", system: "electricity", provenance: "design_assumption", note: ILLUSTRATIVE },

    // Earnings
    { id: "stallDayRate", label: "Bayo's stall: a full day's pay", value: 600_000, unit: "kobo_per_day", system: "employment", provenance: "uncertain", note: "Within reported artisan earnings of roughly ₦80,000 to ₦300,000 a month.", evidenceRefIds: ["guardian-informal-earnings"] },
    { id: "computerVillageRate", label: "Computer Village kiosk: a full day's pay", value: 950_000, unit: "kobo_per_day", system: "employment", provenance: "uncertain", note: "Busier market, more repairs. Within reported artisan earnings.", evidenceRefIds: ["guardian-informal-earnings"] },
    { id: "tailorDayRate", label: "Your tailoring shop: a full day's takings", value: 550_000, unit: "kobo_per_day", system: "employment", provenance: "uncertain", note: "About ₦120,000 a month over 22 days.", evidenceRefIds: ["payscale-tailor"] },
    { id: "marketDayRate", label: "Balogun Market: a full day selling clothes", value: 850_000, unit: "kobo_per_day", system: "employment", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "officeDayRate", label: "Office assistant: pay per working day", value: 454_500, unit: "kobo_per_day", system: "employment", provenance: "design_assumption", note: "₦100,000 a month over 22 days: above the ₦70,000 national minimum wage.", evidenceRefIds: ["minimum-wage-2024"] },
    { id: "courseFee", label: "Inverter repair course fee", value: 1_000_000, unit: "kobo", system: "training", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "courseSessionsRequired", label: "Sessions needed to gain a level", value: 3, unit: "sessions", system: "training", provenance: "design_assumption", note: "A game rule." },
    { id: "courseSkillGain", label: "Skill gained", value: 1, unit: "skill_levels", system: "training", provenance: "design_assumption", note: "One level on the game's 0 to 10 scale." },

    // Getting around (minutes, sensitivity to traffic, fares)
    { id: "streetWalkMin", label: "Walk along Ireti Close", value: 3, unit: "minutes", system: "transport", provenance: "fictional", note: "Your stall, shop and the skills centre are on your street." },
    { id: "cvMin", label: "Danfo, Mile 12 to Computer Village (no traffic)", value: 18, unit: "minutes", system: "transport", provenance: "design_assumption", note: "9.1 km along Ikorodu Road.", evidenceRefIds: ["osm-osrm"] },
    { id: "cvFare", label: "Danfo fare, Mile 12 to Ikeja", value: 50_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: ILLUSTRATIVE },
    { id: "balogunWalkMin", label: "Walk from CMS to Balogun Market", value: 12, unit: "minutes", system: "transport", provenance: "design_assumption", note: "Through the crowded streets of Lagos Island." },
    { id: "rainChance", label: "Chance of a rainy day", value: 25, unit: "percent", system: "transport", provenance: "uncertain", note: "Rainy season assumption. Rain slows roads, not ferries." },
    { id: "rainSlowdown", label: "Extra road time when it rains", value: 25, unit: "percent", system: "transport", provenance: "design_assumption", note: ILLUSTRATIVE },

    // Sensitivity of each corridor to city-wide traffic (100 = slows fully with the peak)
    { id: "zeroSens", label: "Unaffected by traffic", value: 0, unit: "percent", system: "transport", provenance: "design_assumption", note: "Walking and ferries do not sit in road traffic." },
    { id: "localSens", label: "Ikorodu local roads: traffic sensitivity", value: 30, unit: "percent", system: "transport", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "okadaSens", label: "Okada: traffic sensitivity", value: 10, unit: "percent", system: "transport", provenance: "design_assumption", note: "Okada weave through traffic." },
    { id: "ikoroduRoadSens", label: "Ikorodu Road: traffic sensitivity", value: 100, unit: "percent", system: "transport", provenance: "design_assumption", note: "Calibrated so peak trips reach the reported 2.5 to 4 hours.", evidenceRefIds: ["faster-ikorodu-vi"] },
    { id: "thirdMainlandSens", label: "Third Mainland Bridge corridor: traffic sensitivity", value: 100, unit: "percent", system: "transport", provenance: "design_assumption", note: "Calibrated so peak trips reach the reported 2.5 to 4 hours.", evidenceRefIds: ["faster-ikorodu-vi"] },
    { id: "brtSens", label: "BRT: traffic sensitivity", value: 45, unit: "percent", system: "transport", provenance: "design_assumption", note: "Dedicated lanes on parts of the corridor; shared and junction delays elsewhere." },
    { id: "islandSens", label: "Island streets: traffic sensitivity", value: 80, unit: "percent", system: "transport", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "lekkiEpeSens", label: "Lekki-Epe Expressway: traffic sensitivity", value: 90, unit: "percent", system: "transport", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "bridgeSens", label: "Fourth Mainland Bridge: traffic sensitivity", value: 25, unit: "percent", system: "transport", provenance: "uncertain", note: "Hypothetical: a new tolled road with a BRT lane would start uncongested." },

    // Free-flow minutes (no traffic)
    { id: "walkHomeGarageMin", label: "Walk to Ikorodu Garage", value: 8, unit: "minutes", system: "transport", provenance: "design_assumption", note: "0.6 km." },
    { id: "homeJettyMin", label: "Keke to the ferry terminal", value: 12, unit: "minutes", system: "transport", provenance: "design_assumption", note: "4 km on local roads.", evidenceRefIds: ["osm-osrm"] },
    { id: "okadaJettyMin", label: "Okada to the ferry terminal", value: 8, unit: "minutes", system: "transport", provenance: "design_assumption", note: "4 km." },
    { id: "garageMile12Min", label: "Danfo, Ikorodu Garage to Mile 12 (no traffic)", value: 20, unit: "minutes", system: "transport", provenance: "design_assumption", note: "13.8 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "mile12CmsMin", label: "Danfo, Mile 12 to CMS via Third Mainland Bridge (no traffic)", value: 28, unit: "minutes", system: "transport", provenance: "design_assumption", note: "22.0 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "brtMin", label: "BRT, Ikorodu to CMS (no traffic)", value: 55, unit: "minutes", system: "transport", provenance: "uncertain", note: "Reported 45 to 75 minutes off-peak over 34.7 km.", evidenceRefIds: ["lagoscool-ikorodu", "osm-osrm"] },
    { id: "cmsViMin", label: "Bus, CMS to Victoria Island", value: 15, unit: "minutes", system: "transport", provenance: "design_assumption", note: "5.6 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "cmsLekkiMin", label: "Bus, CMS to Lekki Phase 1", value: 22, unit: "minutes", system: "transport", provenance: "design_assumption", note: "11.3 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "ferryMin", label: "Ferry, Ikorodu to Falomo", value: 50, unit: "minutes", system: "transport", provenance: "evidence_based", note: "LAGFERRY's published journey time.", evidenceRefIds: ["lagferry-schedule"] },
    { id: "falomoViMin", label: "Bus, Falomo to Victoria Island", value: 10, unit: "minutes", system: "transport", provenance: "design_assumption", note: "2.6 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "falomoLekkiMin", label: "Bus, Falomo to Lekki Phase 1", value: 15, unit: "minutes", system: "transport", provenance: "design_assumption", note: "6.5 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "garageItamagaMin", label: "Bus, Ikorodu Garage to Itamaga", value: 12, unit: "minutes", system: "transport", provenance: "design_assumption", note: "6.4 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "bridgeMin", label: "BRT across the Fourth Mainland Bridge (no traffic)", value: 35, unit: "minutes", system: "transport", provenance: "uncertain", note: "Hypothetical: about 38 km at 65 km/h.", evidenceRefIds: ["fourth-mainland-bridge"] },
    { id: "ajahLekkiMin", label: "Bus, Ajah to Lekki Phase 1", value: 20, unit: "minutes", system: "transport", provenance: "design_assumption", note: "13.5 km.", evidenceRefIds: ["osm-osrm"] },
    { id: "ajahViMin", label: "Bus, Ajah to Victoria Island", value: 30, unit: "minutes", system: "transport", provenance: "design_assumption", note: "19.5 km.", evidenceRefIds: ["osm-osrm"] },

    // Waiting at stops (scaled by traffic: queues grow at peak)
    { id: "danfoWait", label: "Average wait for a danfo", value: 5, unit: "minutes", system: "transport", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "brtWait", label: "Average BRT queue off-peak", value: 10, unit: "minutes", system: "transport", provenance: "design_assumption", note: "Queues at Ikorodu terminal grow long at peak. Illustrative." },
    { id: "busWait", label: "Average wait for a bus on the Island", value: 5, unit: "minutes", system: "transport", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "bridgeBrtWait", label: "Average wait for the bridge BRT off-peak", value: 3, unit: "minutes", system: "transport", provenance: "uncertain", note: "Hypothetical: a new, frequent BRT service on its own lane." },

    // Fares
    { id: "freeFare", label: "No fare", value: 0, unit: "kobo_per_trip", system: "transport", provenance: "design_assumption", note: "Walking." },
    { id: "kekeFare", label: "Keke fare, home to the jetty", value: 50_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: "Local keke fares vary by distance and time." },
    { id: "okadaFare", label: "Okada fare, home to the jetty", value: 80_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: "Okada remain legal in Ikorodu; banned in ten other LGAs.", evidenceRefIds: ["okada-ban-2022"] },
    { id: "danfoGarageFare", label: "Danfo fare, Ikorodu to Mile 12", value: 50_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: "Danfo fares Ikorodu to CMS reported at ₦800 to ₦1,200 in total.", evidenceRefIds: ["lagoscool-ikorodu"] },
    { id: "danfoIslandFare", label: "Danfo fare, Mile 12 to CMS", value: 70_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: "Danfo fares Ikorodu to CMS reported at ₦800 to ₦1,200 in total.", evidenceRefIds: ["lagoscool-ikorodu"] },
    { id: "brtFare", label: "BRT fare, Ikorodu to CMS", value: 80_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: "Reported ₦600 to ₦1,000 in 2026.", evidenceRefIds: ["lagoscool-ikorodu"] },
    { id: "islandBusFare", label: "Bus fare on the Island", value: 50_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: ILLUSTRATIVE },
    { id: "lekkiBusFare", label: "Bus fare to Lekki", value: 60_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: ILLUSTRATIVE },
    { id: "ferryFare", label: "Ferry fare, Ikorodu to Falomo", value: 220_000, unit: "kobo_per_trip", system: "transport", provenance: "evidence_based", note: "LAGFERRY's published fare.", evidenceRefIds: ["lagferry-schedule"] },
    { id: "itamagaFare", label: "Bus fare, Ikorodu Garage to Itamaga", value: 30_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: ILLUSTRATIVE },
    { id: "bridgeFare", label: "BRT fare across the Fourth Mainland Bridge", value: 150_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: "Hypothetical fare including the toll. The real tolls are not set." },
    { id: "ajahLekkiFare", label: "Bus fare, Ajah to Lekki Phase 1", value: 50_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: ILLUSTRATIVE },
    { id: "ajahViFare", label: "Bus fare, Ajah to Victoria Island", value: 70_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: ILLUSTRATIVE },

    // A day at the beach
    { id: "beachEntry", label: "Elegushi Beach gate fee", value: 200_000, unit: "kobo", system: "household", provenance: "evidence_based", note: "Adult gate fee; lounges cost extra.", evidenceRefIds: ["nairametrics-beaches-2026"] },
    { id: "beachOpens", label: "Beach day starts", value: H(10), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "10:00." },
    { id: "beachCloses", label: "Beach day ends", value: H(18, 30), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Around sunset." },
    { id: "beachRestPerHour", label: "Energy restored per hour at the beach", value: 8, unit: "energy_per_hour", system: "household", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "beachKekeMin", label: "Keke, Lekki Phase 1 to Elegushi Beach", value: 10, unit: "minutes", system: "transport", provenance: "design_assumption", note: "About 3 km via the expressway and Elegushi Beach Road.", evidenceRefIds: ["osm-elegushi"] },
    { id: "beachKekeFare", label: "Keke fare to Elegushi Beach", value: 50_000, unit: "kobo_per_trip", system: "transport", provenance: "uncertain", note: ILLUSTRATIVE },

    // Places on your street
    { id: "bukaOpens", label: "Buka opens", value: H(7), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Breakfast to late dinner." },
    { id: "bukaCloses", label: "Buka closes", value: H(21), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "21:00." },
    { id: "bukaMeal", label: "A plate of amala and meat at the buka", value: 200_000, unit: "kobo", system: "household", provenance: "uncertain", note: "About ₦1,600 at one Lagos buka in 2024; raised for 2026 prices.", evidenceRefIds: ["foodieinlagos-buka"] },
    { id: "bukaMinutes", label: "Time for a meal at the buka", value: 30, unit: "minutes", system: "household", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "bukaEnergy", label: "Energy from a proper meal", value: 6, unit: "energy", system: "household", provenance: "design_assumption", note: GAME_MEASURE },
    { id: "churchOpens", label: "Church open", value: H(6), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "06:00." },
    { id: "churchCloses", label: "Church closes", value: H(21), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "21:00." },
    { id: "churchService", label: "Evening service", value: H(18), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Many Lagos churches hold weekday evening services or Bible study; the game holds one every evening at 18:00." },
    { id: "churchMinutes", label: "Length of the evening service", value: 90, unit: "minutes", system: "household", provenance: "design_assumption", note: ILLUSTRATIVE },
    { id: "churchEnergy", label: "Energy from the service and fellowship", value: 4, unit: "energy", system: "household", provenance: "design_assumption", note: `Calm, singing, friends. ${GAME_MEASURE}` },
    { id: "mosqueOpens", label: "Mosque open", value: H(5), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "From Fajr." },
    { id: "mosqueCloses", label: "Mosque closes", value: H(21), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "After Isha." },
    { id: "fajr", label: "Fajr prayer", value: H(5, 5), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Approximate Lagos time in October; mosques announce exact times." },
    { id: "dhuhr", label: "Dhuhr prayer", value: H(12, 45), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Approximate Lagos time in October." },
    { id: "asr", label: "Asr prayer", value: H(16), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Approximate Lagos time in October." },
    { id: "maghrib", label: "Maghrib prayer", value: H(18, 45), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Approximate Lagos time in October (sunset)." },
    { id: "isha", label: "Isha prayer", value: H(19, 55), unit: "clock_minutes", system: "household", provenance: "design_assumption", note: "Approximate Lagos time in October." },
    { id: "mosqueMinutes", label: "Time at the mosque for one prayer", value: 30, unit: "minutes", system: "household", provenance: "design_assumption", note: "Prayer, then a few words with neighbours." },
    { id: "mosqueEnergy", label: "Energy from prayer and community", value: 3, unit: "energy", system: "household", provenance: "design_assumption", note: GAME_MEASURE },
  ],

  congestion: {
    points: [
      [0, 100], [H(4, 30), 100], [H(5), 105], [H(5, 30), 120], [H(6), 165], [H(6, 30), 225], [H(7), 270], [H(7, 30), 290], [H(8, 30), 290], [H(9, 30), 240], [H(10, 30), 170], [H(11, 30), 140],
      [H(15), 140], [H(16), 190], [H(17), 260], [H(18), 290], [H(19), 260], [H(20), 200], [H(21), 150], [H(22), 110], [1440, 100],
    ],
    provenance: "design_assumption",
    note: "City-wide road congestion through the day. Peaks follow the reported 6 to 10 am and 4 to 9 pm rush hours, sized so a peak Ikorodu to Island trip takes about 3 hours.",
    evidenceRefIds: ["lagoscool-ikorodu", "faster-ikorodu-vi"],
  },

  nodes: [
    { id: "home", name: "Ireti Close, Ikorodu (home)", lngLat: [3.5101, 6.6203], kind: "home" },
    { id: "stall", name: "Bayo's stall, Ireti Close", lngLat: [3.5109, 6.6208], kind: "local" },
    { id: "shop", name: "Your shop, Ireti Close", lngLat: [3.5114, 6.6199], kind: "local" },
    { id: "centre", name: "Ireti Skills Centre", lngLat: [3.5094, 6.6195], kind: "local" },
    { id: "garage", name: "Ikorodu Garage", lngLat: [3.5069, 6.6176], kind: "terminal" },
    { id: "jetty", name: "Ikorodu Ferry Terminal", lngLat: [3.489, 6.6025], kind: "jetty" },
    { id: "mile12", name: "Mile 12", lngLat: [3.4, 6.6059], kind: "junction" },
    { id: "ikeja", name: "Computer Village, Ikeja", lngLat: [3.3421, 6.5979], kind: "work" },
    { id: "cms", name: "CMS, Lagos Island", lngLat: [3.3895, 6.4525], kind: "terminal" },
    { id: "balogun", name: "Balogun Market, Lagos Island", lngLat: [3.3851, 6.4579], kind: "work" },
    { id: "falomo", name: "Five Cowries Terminal, Falomo", lngLat: [3.43, 6.4445], kind: "jetty" },
    { id: "vi", name: "Victoria Island", lngLat: [3.42, 6.43], kind: "work" },
    { id: "lekki", name: "Lekki Phase 1", lngLat: [3.47, 6.444], kind: "work" },
    { id: "itamaga", name: "Itamaga (bridge, north end)", lngLat: [3.543, 6.64], kind: "junction" },
    { id: "ajah", name: "Abraham Adesanya, Ajah", lngLat: [3.556, 6.47], kind: "junction" },
    { id: "beach", name: "Elegushi Beach, Lekki", lngLat: [3.4804, 6.4246], kind: "leisure" },
  ],

  legs: [
    { id: "walkStall", from: "home", to: "stall", mode: "walk", label: "Walk", via: "Ireti Close", freeMinutes: "streetWalkMin", sensitivity: "zeroSens", fare: "freeFare", road: false, geometry: { path: [[3.5101, 6.6203], [3.5109, 6.6208]] }, note: "Down your street." },
    { id: "walkShop", from: "home", to: "shop", mode: "walk", label: "Walk", via: "Ireti Close", freeMinutes: "streetWalkMin", sensitivity: "zeroSens", fare: "freeFare", road: false, geometry: { path: [[3.5101, 6.6203], [3.5114, 6.6199]] }, note: "Down your street." },
    { id: "walkCentre", from: "home", to: "centre", mode: "walk", label: "Walk", via: "Ireti Close", freeMinutes: "streetWalkMin", sensitivity: "zeroSens", fare: "freeFare", road: false, geometry: { path: [[3.5101, 6.6203], [3.5094, 6.6195]] }, note: "Down your street." },
    { id: "walkGarage", from: "home", to: "garage", mode: "walk", label: "Walk", via: "your street", freeMinutes: "walkHomeGarageMin", sensitivity: "zeroSens", fare: "freeFare", road: false, geometry: { route: "home-garage" }, note: "A short walk to the BRT terminal and danfo park." },
    { id: "kekeJetty", from: "home", to: "jetty", mode: "keke", label: "Keke", via: "Ikorodu local roads", freeMinutes: "homeJettyMin", sensitivity: "localSens", fare: "kekeFare", road: true, geometry: { route: "home-jetty" }, note: "Keke to the ferry terminal." },
    { id: "okadaJetty", from: "home", to: "jetty", mode: "okada", label: "Okada", via: "Ikorodu local roads", freeMinutes: "okadaJettyMin", sensitivity: "okadaSens", fare: "okadaFare", road: true, geometry: { route: "home-jetty" }, note: "Faster than a keke and dearer. Legal in Ikorodu; banned on the Island and in Kosofe." },
    { id: "danfoMile12", from: "garage", to: "mile12", mode: "danfo", label: "Danfo", via: "Ikorodu Road", freeMinutes: "garageMile12Min", sensitivity: "ikoroduRoadSens", fare: "danfoGarageFare", baseWait: "danfoWait", road: true, geometry: { route: "garage-mile12" }, note: "Yellow danfo down Ikorodu Road." },
    { id: "danfoCms", from: "mile12", to: "cms", mode: "danfo", label: "Danfo", via: "the Third Axial Road and Third Mainland Bridge", freeMinutes: "mile12CmsMin", sensitivity: "thirdMainlandSens", fare: "danfoIslandFare", baseWait: "danfoWait", road: true, geometry: { route: "mile12-cms-3mb" }, note: "The classic route onto the Island over the Third Mainland Bridge." },
    { id: "brtCms", from: "garage", to: "cms", mode: "brt", label: "BRT", via: "Ikorodu Road, Western Avenue and Eko Bridge", freeMinutes: "brtMin", sensitivity: "brtSens", fare: "brtFare", baseWait: "brtWait", road: true, geometry: { route: "garage-cms-brt" }, note: "The longest BRT corridor in Lagos. Faster where the lane is clear, but the queue at Ikorodu grows long." },
    { id: "busCmsVi", from: "cms", to: "vi", mode: "bus", label: "Bus", via: "Lagos Island", freeMinutes: "cmsViMin", sensitivity: "islandSens", fare: "islandBusFare", baseWait: "busWait", road: true, geometry: { route: "cms-vi" }, note: "Across the Island to Victoria Island." },
    { id: "busCmsLekki", from: "cms", to: "lekki", mode: "bus", label: "Bus", via: "Lekki-Ikoyi Link and Admiralty Way", freeMinutes: "cmsLekkiMin", sensitivity: "lekkiEpeSens", fare: "lekkiBusFare", baseWait: "busWait", road: true, geometry: { route: "cms-lekki" }, note: "From CMS to Lekki Phase 1." },
    {
      id: "ferry", from: "jetty", to: "falomo", mode: "ferry", label: "Ferry", via: "the Lagos Lagoon", freeMinutes: "ferryMin", sensitivity: "zeroSens", fare: "ferryFare", road: false,
      departures: { toWork: [H(6, 30), H(6, 40), H(8), H(8, 10)], toHome: [H(16, 30), H(16, 40), H(18), H(18, 10)] },
      geometry: { path: [[3.489, 6.6025], [3.476, 6.592], [3.462, 6.571], [3.452, 6.545], [3.444, 6.516], [3.438, 6.49], [3.435, 6.467], [3.43, 6.4445]] },
      note: "LAGFERRY's published Ikorodu to Falomo times. Evening return times are inferred from the afternoon schedule.",
    },
    { id: "busFalomoVi", from: "falomo", to: "vi", mode: "bus", label: "Bus", via: "Falomo and Awolowo Road", freeMinutes: "falomoViMin", sensitivity: "islandSens", fare: "islandBusFare", baseWait: "busWait", road: true, geometry: { route: "falomo-vi" }, note: "A short ride from the ferry to Victoria Island." },
    { id: "busFalomoLekki", from: "falomo", to: "lekki", mode: "bus", label: "Bus", via: "Lekki-Ikoyi Link Bridge", freeMinutes: "falomoLekkiMin", sensitivity: "lekkiEpeSens", fare: "lekkiBusFare", baseWait: "busWait", road: true, geometry: { route: "falomo-lekki" }, note: "From the ferry to Lekki Phase 1." },
    { id: "busItamaga", from: "garage", to: "itamaga", mode: "bus", label: "Bus", via: "Ikorodu to Itamaga", freeMinutes: "garageItamagaMin", sensitivity: "localSens", fare: "itamagaFare", baseWait: "busWait", road: true, geometry: { route: "garage-itamaga" }, requires: { lever: "fourthMainland", option: "open" }, hypothetical: true, note: "Feeder bus to the bridge." },
    {
      id: "bridgeBrt", from: "itamaga", to: "ajah", mode: "brt", label: "Bridge BRT", via: "the Fourth Mainland Bridge (proposed)", freeMinutes: "bridgeMin", sensitivity: "bridgeSens", fare: "bridgeFare", baseWait: "bridgeBrtWait", road: true,
      geometry: { path: [[3.543, 6.64], [3.546, 6.622], [3.549, 6.602], [3.552, 6.585], [3.556, 6.568], [3.561, 6.545], [3.566, 6.523], [3.57, 6.504], [3.566, 6.488], [3.556, 6.47]] },
      requires: { lever: "fourthMainland", option: "open" }, hypothetical: true,
      note: "Hypothetical. Drawn along the published alignment (Itamaga, Baiyeku, across the lagoon to Langbasa and Ajah); the line is approximate.",
    },
    { id: "busAjahLekki", from: "ajah", to: "lekki", mode: "bus", label: "Bus", via: "the Lekki-Epe Expressway", freeMinutes: "ajahLekkiMin", sensitivity: "lekkiEpeSens", fare: "ajahLekkiFare", baseWait: "busWait", road: true, geometry: { route: "ajah-lekki" }, note: "Along the Lekki-Epe Expressway." },
    { id: "busAjahVi", from: "ajah", to: "vi", mode: "bus", label: "Bus", via: "the Lekki-Epe Expressway", freeMinutes: "ajahViMin", sensitivity: "lekkiEpeSens", fare: "ajahViFare", baseWait: "busWait", road: true, geometry: { route: "ajah-vi" }, note: "All the way along the Lekki-Epe Expressway to Victoria Island." },
    { id: "kekeBeach", from: "lekki", to: "beach", mode: "keke", label: "Keke", via: "Elegushi Beach Road", freeMinutes: "beachKekeMin", sensitivity: "lekkiEpeSens", fare: "beachKekeFare", road: true, geometry: { path: [[3.47, 6.444], [3.4825, 6.4329], [3.4804, 6.4254], [3.4804, 6.4246]] }, note: "Off the Lekki-Epe Expressway down to the beach. Drawn by hand along Elegushi Beach Road." },
    { id: "danfoIkeja", from: "mile12", to: "ikeja", mode: "danfo", label: "Danfo", via: "Ikorodu Road and Ojota", freeMinutes: "cvMin", sensitivity: "ikoroduRoadSens", fare: "cvFare", baseWait: "danfoWait", road: true, geometry: { route: "mile12-ikeja" }, note: "To Computer Village, the biggest phone market in West Africa." },
    { id: "walkBalogun", from: "cms", to: "balogun", mode: "walk", label: "Walk", via: "Lagos Island streets", freeMinutes: "balogunWalkMin", sensitivity: "zeroSens", fare: "freeFare", road: false, geometry: { path: [[3.3895, 6.4525], [3.388, 6.4545], [3.3851, 6.4579]] }, note: "On foot through the market crowds." },
  ],

  levers: [
    {
      id: "fourthMainland",
      label: "Fourth Mainland Bridge",
      system: "transport",
      options: [
        { id: "notBuilt", label: "Not built (today)", description: "Ikorodu's road links to the Island all run through Ikorodu Road and the Third Mainland or Eko bridges." },
        {
          id: "open",
          label: "Open (hypothetical)",
          description: "The proposed 38 km bridge from Itamaga to Ajah, with a BRT lane. Some traffic leaves Ikorodu Road and the Third Mainland Bridge; more lands on the Lekki-Epe Expressway.",
          overrides: {
            ikoroduRoadSens: { value: 80, provenance: "uncertain", note: "Hypothetical: some trips divert to the new bridge.", evidenceRefIds: ["fourth-mainland-bridge"] },
            thirdMainlandSens: { value: 80, provenance: "uncertain", note: "Hypothetical: some trips divert to the new bridge.", evidenceRefIds: ["fourth-mainland-bridge"] },
            lekkiEpeSens: { value: 100, provenance: "uncertain", note: "Hypothetical: bridge traffic lands on the Lekki-Epe Expressway at Ajah." },
          },
        },
      ],
    },
    {
      id: "ferry",
      label: "Ferry service",
      system: "transport",
      options: [
        { id: "today", label: "Today's timetable", description: "Two boats, four morning departures from Ikorodu, at a ₦2,200 fare." },
        {
          id: "frequent",
          label: "Frequent ferries (hypothetical)",
          description: "A boat every 20 minutes at rush hour and a lower, subsidised fare.",
          overrides: { ferryFare: { value: 150_000, provenance: "uncertain", note: "Hypothetical subsidised fare." } },
          departures: { ferry: { toWork: every(H(5, 30), H(9, 30), 20), toHome: every(H(16), H(20), 20) } },
        },
      ],
    },
    {
      id: "electricity",
      label: "Electricity",
      system: "electricity",
      options: [
        { id: "unreliable", label: "Unreliable feeder (today)", description: "Frequent power cuts on your street at work hours and at night. A low tariff." },
        {
          id: "reliable",
          label: "Reliable feeder (hypothetical)",
          description: "Power cuts become rare, and the weekly tariff goes up.",
          overrides: {
            workOutageChance: { value: 10, provenance: "uncertain", note: "Assumed improvement, closer to a Band A promise of 20 hours a day.", evidenceRefIds: ["nerc-bands"] },
            eveningOutageChance: { value: 15, provenance: "uncertain", note: "Assumed improvement.", evidenceRefIds: ["nerc-bands"] },
            weeklyTariff: { value: 250_000, provenance: "uncertain", note: "Assumes better supply costs more. Illustrative." },
          },
        },
      ],
    },
  ],

  home: "home",
  workplaces: [
    { id: "stall", node: "stall", label: "Uncle Bayo's stall", description: "Fix phones at Bayo's stall on your street.", kind: "work", employment: "self_employed", pay: "stallDayRate", shiftStart: "dayStart", shiftEnd: "dayEnd", power: "grid", powerNote: "Bayo's tools run on the street feeder.", workKind: "stall", local: true },
    { id: "computerVillage", node: "ikeja", label: "Computer Village, Ikeja", description: "A day at a busy repair kiosk in Computer Village. Better money, a long ride.", kind: "work", employment: "self_employed", pay: "computerVillageRate", shiftStart: "dayStart", shiftEnd: "dayEnd", power: "independent", powerNote: "Shops there run generators; the cost is in the rent.", workKind: "kiosk", local: false },
    { id: "tailorShop", node: "shop", label: "Your tailoring shop", description: "Sew orders at your shop on your street.", kind: "work", employment: "self_employed", pay: "tailorDayRate", shiftStart: "dayStart", shiftEnd: "dayEnd", power: "grid", powerNote: "Your electric machine runs on the street feeder.", workKind: "tailor", local: true },
    { id: "balogun", node: "balogun", label: "Balogun Market", description: "Sell ready-made clothes at Balogun Market on Lagos Island.", kind: "work", employment: "self_employed", pay: "marketDayRate", shiftStart: "dayStart", shiftEnd: "dayEnd", power: "none", powerNote: "A market stall needs no power.", workKind: "market", local: false },
    { id: "officeVI", node: "vi", label: "Office, Victoria Island", description: "Your 8 to 5 job at a logistics company on Victoria Island.", kind: "work", employment: "employee", pay: "officeDayRate", shiftStart: "dayStart", shiftEnd: "dayEnd", power: "independent", powerNote: "The office has its own generator and inverter.", workKind: "office", local: false },
    { id: "officeLekki", node: "lekki", label: "Office, Lekki Phase 1", description: "Your 8 to 5 job at a logistics company in Lekki.", kind: "work", employment: "employee", pay: "officeDayRate", shiftStart: "dayStart", shiftEnd: "dayEnd", power: "independent", powerNote: "The office has its own generator and inverter.", workKind: "office", local: false },
    { id: "course", node: "centre", label: "Inverter repair class", description: "Half-day class at Ireti Skills Centre. One fee for the week; three sessions earn a skill level.", kind: "study", employment: "self_employed", enrolmentFee: "courseFee", skill: { skill: "inverterRepair", sessionsRequired: "courseSessionsRequired", amount: "courseSkillGain" }, shiftStart: "classStart", shiftEnd: "classEnd", power: "independent", powerNote: "The centre runs on solar panels.", workKind: "class", local: true },
    { id: "beach", node: "beach", label: "Elegushi Beach", description: "A day off at Elegushi Beach in Lekki: sand, music, suya and coconut sellers, horse rides. A long way from Ikorodu.", kind: "leisure", employment: "self_employed", entryFee: "beachEntry", restPerHour: "beachRestPerHour", shiftStart: "beachOpens", shiftEnd: "beachCloses", power: "none", powerNote: "No power needed.", workKind: "outing", local: false },
  ],
  occupations: [
    { id: "phone-repair", label: "Phone repairer", employment: "self_employed", formality: "informal", description: "Fix phones at Uncle Bayo's stall on your street, or take the long ride to Computer Village in Ikeja for better money.", realityNote: "Like most Nigerian workers you are self-employed and informal (85.6% self-employed, 93% informal: NBS 2024). You earn only for the hours you are there.", evidenceRefIds: ["nbs-nlfs-q2-2024"], workplaces: ["stall", "computerVillage", "course"] },
    { id: "tailor", label: "Tailor", employment: "self_employed", formality: "informal", description: "Sew at your own shop on your street, or sell ready-made clothes at Balogun Market on Lagos Island.", realityNote: "Self-employed and informal. Your machine needs power, so power cuts hit your takings directly.", evidenceRefIds: ["nbs-nlfs-q2-2024", "payscale-tailor"], workplaces: ["tailorShop", "balogun", "course"] },
    { id: "office-vi", label: "Office assistant, Victoria Island", employment: "employee", formality: "formal", description: "A salaried 8 to 5 job on Victoria Island. You must get there every day.", realityNote: "One of the 14.4% of workers who are employees (NBS 2024). Steady pay, but the commute from Ikorodu decides your sleep.", evidenceRefIds: ["nbs-nlfs-q2-2024", "minimum-wage-2024"], workplaces: ["officeVI", "course"] },
    { id: "office-lekki", label: "Office assistant, Lekki", employment: "employee", formality: "formal", description: "A salaried 8 to 5 job in Lekki Phase 1.", realityNote: "Lekki is where a Fourth Mainland Bridge from Ikorodu would land.", evidenceRefIds: ["nbs-nlfs-q2-2024", "fourth-mainland-bridge"], workplaces: ["officeLekki", "course"] },
  ],

  outings: [
    { id: "buka", label: "Mama Put Buka", action: "A plate of amala, ewedu and meat", description: "Hot amala and gbegiri, rice and stew, the radio on and people arguing about football.", minutes: "bukaMinutes", cost: "bukaMeal", energy: "bukaEnergy", opens: "bukaOpens", closes: "bukaCloses", news: false },
    { id: "church", label: "Ireti Close church", action: "Evening service and fellowship", description: "Singing, a short sermon, and the aunties who know everything happening on the street.", minutes: "churchMinutes", energy: "churchEnergy", opens: "churchOpens", closes: "churchCloses", sessions: ["churchService"], news: true },
    { id: "mosque", label: "Central Mosque", action: "Prayer at the mosque", description: "Join the next prayer, then a few words with neighbours outside.", minutes: "mosqueMinutes", energy: "mosqueEnergy", opens: "mosqueOpens", closes: "mosqueCloses", sessions: ["fajr", "dhuhr", "asr", "maghrib", "isha"], news: true },
  ],

  caveats: [
    "This is a game model, not a forecast. Every number is labelled: sourced, illustrative, fictional or uncertain.",
    "Traffic is a single time-of-day profile calibrated to reported trip times, not a traffic simulation.",
    "The Fourth Mainland Bridge has not been built; its effects here are hypothetical.",
    "Energy is a game measure of tiredness, not a health claim.",
    "The church, mosque and buka are fictional; prayer and service times are approximate.",
  ],
  debriefQuestions: ["Which change helped you most: the bridge, frequent ferries or steady power? Who pays for each?"],
} satisfies LifeScenarioInput;
