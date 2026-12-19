-- DEMO courts so the map isn't empty on day one. These are made-up courts placed at area centres.
-- Delete them and add real courts (name, area, exact lat/lng) before launch:
--   delete from courts where name like '% (demo)';
insert into courts (name, area, emirate, lat, lng, indoor, surface)
select v.name, v.area, v.emirate::emirate, v.lat, v.lng, v.indoor, v.surface from (values
  ('The Cage (demo)', 'Al Barsha', 'Dubai', 25.1136, 55.2003, false, 'Acrylic'),
  ('Marina Rooftop (demo)', 'Dubai Marina', 'Dubai', 25.0805, 55.1403, false, 'Sport tile'),
  ('Creek Park Courts (demo)', 'Oud Metha', 'Dubai', 25.2399, 55.3325, false, 'Asphalt'),
  ('Northside Arena (demo)', 'Al Quoz', 'Dubai', 25.153, 55.242, true, 'Hardwood'),
  ('Corniche Blacktop (demo)', 'Corniche', 'Abu Dhabi', 24.4764, 54.341, false, 'Acrylic'),
  ('Capital Dome (demo)', 'Khalifa City', 'Abu Dhabi', 24.4196, 54.577, true, 'Hardwood'),
  ('Saadiyat Courts (demo)', 'Saadiyat', 'Abu Dhabi', 24.542, 54.433, false, 'Sport tile'),
  ('Al Majaz Hoops (demo)', 'Al Majaz', 'Sharjah', 25.3256, 55.3864, false, 'Acrylic'),
  ('Skills Lab Gym (demo)', 'Muwaileh', 'Sharjah', 25.293, 55.459, true, 'Hardwood'),
  ('Ajman Beach Court (demo)', 'Corniche', 'Ajman', 25.411, 55.438, false, 'Asphalt'),
  ('Oasis Hall (demo)', 'Al Jimi', 'Al Ain', 24.242, 55.736, true, 'Hardwood'),
  ('Mountain Court (demo)', 'Al Hamra', 'Ras Al Khaimah', 25.696, 55.782, false, 'Acrylic'),
  ('East Coast Run (demo)', 'Fujairah City', 'Fujairah', 25.1288, 56.3265, false, 'Asphalt'),
  ('UAQ Waterfront (demo)', 'Old Town', 'Umm Al Quwain', 25.565, 55.555, false, 'Sport tile')
) as v(name, area, emirate, lat, lng, indoor, surface)
where not exists (select 1 from courts c where c.name = v.name);
