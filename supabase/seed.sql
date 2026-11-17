-- Demo accounts. First create these three users in the dashboard
-- (Authentication > Users > Add user > Create new user, tick "Auto Confirm User"):
--   trainer@clientsync.test
--   client1@clientsync.test
--   client2@clientsync.test
-- Then run this in the SQL Editor to give them roles.

insert into profiles (id, role, full_name)
select id, 'trainer', 'Demo Trainer' from auth.users where email = 'trainer@clientsync.test';

insert into profiles (id, role, full_name, trainer_id)
select u.id, 'client', 'Client One', t.id
from auth.users u, auth.users t
where u.email = 'client1@clientsync.test' and t.email = 'trainer@clientsync.test';

-- Client Two has the same trainer but must never see Client One's videos (Story 6 AC2)
insert into profiles (id, role, full_name, trainer_id)
select u.id, 'client', 'Client Two', t.id
from auth.users u, auth.users t
where u.email = 'client2@clientsync.test' and t.email = 'trainer@clientsync.test';
