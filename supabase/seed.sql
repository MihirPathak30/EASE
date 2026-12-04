-- EASE Seed Data for Pune Metro Line 2 (Ramwadi–Kharadi) & Line 3 (Hinjewadi)
-- Run after supabase/schema.sql

insert into public.brand_settings (id, name, short_code, tagline)
values ('default', 'EASE', 'EA', 'Ramwadi Metro ↔ Kharadi IT Corridor')
on conflict (id) do nothing;

insert into public.corridors (id, label, line_badge, metro_interchange, summary) values
  ('kharadi-ramwadi', 'Ramwadi Metro ↔ Kharadi IT Corridor', 'Line 2 (Aqua) • Primary Pilot', 'Ramwadi Metro Station', 'Connects Ramwadi Metro to WTC, EON Phases 1 & 2, and Gera Commerzone.'),
  ('hinjewadi-line3', 'Line 3 Metro ↔ Hinjewadi Phases 1–3', 'Line 3 (Pink) • Expansion', 'Wipro Circle / Infosys Metro', 'Feeder loop from Line 3 stations into Infosys, TCS, Quadron, and Phase 3 campuses.')
on conflict (id) do nothing;

insert into public.corridor_stops (id, corridor_id, name, short_name, zone, km_from_origin, eta_mins_from_origin, sort_order) values
  ('ramwadi-metro', 'kharadi-ramwadi', 'Ramwadi Metro Station (Line 2 Gate 2)', 'Ramwadi Metro', 'METRO', 0, 0, 1),
  ('viman-nagar', 'kharadi-ramwadi', 'Viman Nagar / Phoenix Marketcity', 'Viman Nagar', 'TRANSIT', 1.8, 6, 2),
  ('kharadi-bypass', 'kharadi-ramwadi', 'Kharadi Bypass (Nagar Rd Junction)', 'Kharadi Bypass', 'TRANSIT', 3.4, 11, 3),
  ('wtc-kharadi', 'kharadi-ramwadi', 'World Trade Center (WTC) Kharadi', 'WTC Kharadi', 'IT_PARK', 4.9, 16, 4),
  ('eon-phase-1', 'kharadi-ramwadi', 'EON IT Park Phase 1 (Main Gate)', 'EON Phase 1', 'IT_PARK', 5.5, 19, 5),
  ('eon-phase-2', 'kharadi-ramwadi', 'EON IT Park Phase 2 (SEZ Gate)', 'EON Phase 2', 'IT_PARK', 6.1, 22, 6),
  ('gera-commerzone', 'kharadi-ramwadi', 'Gera Commerzone / Barclays Campus', 'Gera Commerzone', 'IT_PARK', 6.6, 24, 7),
  ('wipro-circle-metro', 'hinjewadi-line3', 'Wipro Circle Metro Station (Line 3)', 'Wipro Circle Metro', 'METRO', 0, 0, 1),
  ('phase1-rajiv-gandhi', 'hinjewadi-line3', 'Phase 1 • Rajiv Gandhi Infotech Gate', 'Phase 1 Gate', 'IT_PARK', 1.6, 6, 2),
  ('infosys-phase2', 'hinjewadi-line3', 'Phase 2 • Infosys / TechM Campus', 'Infosys Phase 2', 'IT_PARK', 3.8, 13, 3),
  ('quadron-tcs', 'hinjewadi-line3', 'Phase 3 • Quadron / TCS Sahyadri Park', 'TCS / Quadron', 'IT_PARK', 6.2, 21, 4)
on conflict (id) do nothing;

insert into public.shuttles (id, corridor_id, route_label, direction, metro_sync_tag, departure_time, eta_arrival, vehicle_type, plate_number, driver_name, origin_stop_id, destination_stop_id, stops, total_seats, booked_seats, fare_single, status, current_stop_index) values
  ('sh-101', 'kharadi-ramwadi', 'Ramwadi Metro → WTC → EON Phase 1 & 2', 'TO_IT_PARK', 'Synced with Line 2 Train #A-14 (08:48 AM)', '08:52 AM', '09:14 AM', '12-Seater AC EV Shuttle', 'MH-12-EV-4821', 'Sandeep Kulkarni', 'ramwadi-metro', 'eon-phase-2', array['Ramwadi Metro','Viman Nagar','Kharadi Bypass','WTC Kharadi','EON Phase 1','EON Phase 2'], 12, 8, 49, 'BOARDING', 0),
  ('sh-102', 'kharadi-ramwadi', 'Ramwadi Metro → EON Phase 1 → Gera Commerzone', 'TO_IT_PARK', 'Synced with Line 2 Train #A-16 (09:03 AM)', '09:07 AM', '09:31 AM', '12-Seater AC EV Shuttle', 'MH-12-EV-9104', 'Prakash Jadhav', 'ramwadi-metro', 'gera-commerzone', array['Ramwadi Metro','Kharadi Bypass','WTC Kharadi','EON Phase 1','Gera Commerzone'], 12, 5, 49, 'ON_TIME', 0),
  ('sh-103', 'kharadi-ramwadi', 'Ramwadi Metro → WTC → EON Phase 2 (Express)', 'TO_IT_PARK', 'Synced with Line 2 Train #A-18 (09:18 AM)', '09:22 AM', '09:42 AM', '6-Seater EV Ertiga', 'MH-12-EV-3372', 'Mahesh Pawar', 'ramwadi-metro', 'eon-phase-2', array['Ramwadi Metro','WTC Kharadi','EON Phase 2'], 6, 2, 59, 'IN_TRANSIT', 1),
  ('sh-201', 'kharadi-ramwadi', 'EON Phase 2 → EON Phase 1 → WTC → Ramwadi Metro', 'TO_METRO', 'Connects to Line 2 Train #A-52 (06:22 PM)', '05:55 PM', '06:18 PM', '12-Seater AC EV Shuttle', 'MH-12-EV-4821', 'Sandeep Kulkarni', 'eon-phase-2', 'ramwadi-metro', array['EON Phase 2','EON Phase 1','WTC Kharadi','Kharadi Bypass','Ramwadi Metro'], 12, 9, 49, 'ON_TIME', 0),
  ('sh-202', 'kharadi-ramwadi', 'Gera Commerzone → WTC → Ramwadi Metro', 'TO_METRO', 'Connects to Line 2 Train #A-56 (06:52 PM)', '06:25 PM', '06:48 PM', '12-Seater AC EV Shuttle', 'MH-12-EV-9104', 'Prakash Jadhav', 'gera-commerzone', 'ramwadi-metro', array['Gera Commerzone','EON Phase 1','WTC Kharadi','Viman Nagar','Ramwadi Metro'], 12, 4, 49, 'ON_TIME', 0),
  ('sh-301', 'hinjewadi-line3', 'Wipro Circle Metro → Infosys Phase 2 → TCS Quadron', 'TO_IT_PARK', 'Synced with Line 3 Train #P-09 (08:56 AM)', '09:00 AM', '09:21 AM', '12-Seater AC EV Shuttle', 'MH-14-EV-7720', 'Vikram Shinde', 'wipro-circle-metro', 'quadron-tcs', array['Wipro Circle Metro','Phase 1 Gate','Infosys Phase 2','TCS / Quadron'], 12, 7, 49, 'BOARDING', 0),
  ('sh-302', 'hinjewadi-line3', 'TCS Quadron → Infosys Phase 2 → Wipro Circle Metro', 'TO_METRO', 'Connects to Line 3 Train #P-44 (06:30 PM)', '06:02 PM', '06:24 PM', '12-Seater AC EV Shuttle', 'MH-14-EV-7720', 'Vikram Shinde', 'quadron-tcs', 'wipro-circle-metro', array['TCS / Quadron','Infosys Phase 2','Phase 1 Gate','Wipro Circle Metro'], 12, 6, 49, 'ON_TIME', 0)
on conflict (id) do nothing;

insert into public.carpools (id, corridor_id, driver_name, company, email_domain, verified, vehicle, origin, destination_stop_id, destination_name, departure_time, fare_per_seat, platform_fee, total_seats, seats_available, women_only, route_note) values
  ('cp-301', 'kharadi-ramwadi', 'Ananya Deshmukh', 'Barclays', 'barclays.com', true, 'Tata Nexon EV (White)', 'Kalyani Nagar / Ramwadi Metro', 'gera-commerzone', 'Gera Commerzone / Barclays Campus', '09:05 AM', 55, 12, 3, 2, true, 'Picks up at Ramwadi Metro Gate 2 → Kalyani Nagar → Gera Gate 1'),
  ('cp-302', 'kharadi-ramwadi', 'Rohan Joshi', 'ZS Associates', 'zs.com', true, 'Hyundai Creta (Silver)', 'Kothrud (via Aqua Line → Ramwadi)', 'wtc-kharadi', 'World Trade Center (WTC) Kharadi', '09:15 AM', 60, 12, 3, 3, false, 'Daily WTC Tower 3 commute; exact pickup near Phoenix Mall'),
  ('cp-303', 'kharadi-ramwadi', 'Siddharth Nair', 'Synechron', 'synechron.com', true, 'Maruti Grand Vitara Hybrid', 'Wagholi (Kesnand Phata)', 'eon-phase-1', 'EON IT Park Phase 1 (Main Gate)', '09:30 AM', 50, 12, 3, 1, false, 'Via Kharadi Bypass → EON Phase 1 Wing C'),
  ('cp-304', 'kharadi-ramwadi', 'Priya Patwardhan', 'Persistent Systems', 'persistent.com', true, 'MG ZS EV', 'EON IT Park Phase 2 → Ramwadi Metro', 'ramwadi-metro', 'Ramwadi Metro Station (Line 2 Gate 2)', '06:15 PM', 50, 12, 3, 2, false, 'Evening return to Ramwadi Metro before 6:40 PM Aqua Line train'),
  ('cp-401', 'hinjewadi-line3', 'Karanveer Singh', 'Infosys', 'infosys.com', true, 'Tata Punch EV', 'Balewadi High Street / Line 3 Metro', 'infosys-phase2', 'Phase 2 • Infosys / TechM Campus', '09:10 AM', 55, 12, 3, 2, false, 'Drops right at Infosys Phase 2 Main Gate')
on conflict (id) do nothing;

insert into public.corporates (id, company_name, domain, it_park, active_employees, monthly_seats_plan, monthly_spend_inr, co2_saved_kg_month) values
  ('corp-1', 'Barclays Global Service Centre', 'barclays.com', 'Gera Commerzone, Kharadi', 340, 400, 99600, 11420),
  ('corp-2', 'ZS Associates', 'zs.com', 'World Trade Center (WTC), Kharadi', 215, 250, 62250, 7240),
  ('corp-3', 'Synechron Technologies', 'synechron.com', 'EON IT Park Phase 1, Kharadi', 180, 200, 49800, 5890),
  ('corp-4', 'Eaton India Innovation Center', 'eaton.com', 'EON IT Park Phase 2, Kharadi', 145, 175, 43575, 4720)
on conflict (id) do nothing;
