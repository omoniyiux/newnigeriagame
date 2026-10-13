# Research: Ikorodu to the Island, and the Fourth Mainland Bridge

Accessed 9 October 2026. Values used in `src/scenarios/lagos-commute/v1.ts` cite these records; anything not sourced is labelled a design assumption in the game.

## Today's commute
- **Route and time.** Ikorodu Road > Mile 12 > Ojota > Maryland > Yaba > Third Mainland Bridge > CMS. Peak trips to Victoria Island take about 2.5 to 4 hours; leaving before 5:30 am avoids the worst. Peak hours 6 to 10 am and 4 to 9 pm. ([Faster.ng](https://www.faster.ng/from-ikorodu-to-victoria-island), [Lagos.Cool](https://lagos.cool/pcm/transport/ikorodu-to-cms))
- **BRT.** Ikorodu Garage to TBS/CMS, about 32 to 35 km, 45 to 75 minutes off-peak, ₦600 to ₦1,000; longest BRT corridor in Lagos. LAMATA raised fares 13% from 2 March 2026. ([Lagos.Cool](https://lagos.cool/pcm/transport/ikorodu-to-cms), [Channels TV](https://www.channelstv.com/2026/02/24/new-lagos-brt-bus-fares-following-13-increase-full-list/))
- **Ferry.** LAGFERRY Ikorodu to Five Cowries (Falomo): departures 6:30, 6:40, 8:00, 8:10 (two boats) and 3:30, 3:40, 5:00, 5:10 pm; 50 minutes; ₦2,200. ([LAGFERRY](https://lagferry.gov.ng/routes-schedules/)) A guide quotes ₦1,000; the operator's figure is used.
- **Okada.** Banned since 2022 in Eti-Osa, Ikeja, Surulere, Lagos Island, Lagos Mainland, Apapa, Kosofe, Oshodi-Isolo, Somolu and Mushin; Ikorodu is not on the list. ([ICIR](https://www.icirnigeria.org/lagos-state-government-extends-okada-ban-to-four-lgas-five-lcdas/))
- **Rail.** The Red Line (Agbado to Oyingbo) and Blue Line run, but no line serves Ikorodu yet. ([Wikipedia: Red Line](https://en.wikipedia.org/wiki/Red_Line_(Lagos_Transit)))
- **Distances.** From OpenStreetMap via OSRM: Ikorodu Garage to Mile 12 13.8 km; Mile 12 to CMS via the Third Mainland Bridge 22.0 km; BRT corridor 34.7 km; Ajah to Victoria Island 19.5 km.

## The Fourth Mainland Bridge (proposed, not built)
- About 38 km from Itamaga (Ikorodu) via Baiyeku, across the lagoon (a 4.5 km bridge) to Langbasa and Abraham Adesanya, Ajah. 2 x 4 lanes with provision for a BRT lane; 3 toll plazas; 9 interchanges. Cost estimates rose from ₦844 billion (2017) to $2.5 billion (2021). Preferred bidder (CCECC-CRCCIG) named December 2022; construction had not started; completion projected around 2027. ([Wikipedia](https://en.wikipedia.org/wiki/Fourth_Mainland_Bridge), [BusinessDay](https://businessday.ng/analysis/article/four-things-to-know-about-fourth-mainland-bridge-project/), [PPP Lagos](https://x.com/ppplagos/status/1869362461037801793))

## What the model shows (a game model, not a forecast)
- The bridge lands at Ajah, so it helps people working in Lekki more than Victoria Island, where trips still use the congested Lekki-Epe Expressway. At 7:00, a road trip to Lekki drops from about 3 h 20 to 2 h 50.
- A cheaper change, frequent ferries, gives a faster, steadier trip to both Lekki and VI at almost any departure time, because the lagoon has no traffic. The binding constraint today is the timetable (four morning boats).
- Traffic behaviour is a single city-wide time-of-day profile with per-corridor sensitivity, calibrated so peak trips match the reported 2.5 to 4 hours. It is not a traffic simulation.
