-- Amber's Family Kitchen database schema
-- Run this in Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists recipes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text default 'Family Meal',
  protein text default 'Flexible',
  method text default 'Stovetop',
  prep_time text default '10 min',
  cook_time text default '30 min',
  servings integer default 6,
  budget text default '$$',
  estimated_cost numeric default 20,
  kid_rating integer default 4,
  leftover_rating integer default 4,
  freezer_friendly boolean default false,
  favorite boolean default false,
  ingredients jsonb default '[]'::jsonb,
  instructions jsonb default '[]'::jsonb,
  sides jsonb default '[]'::jsonb,
  tags jsonb default '[]'::jsonb,
  source_url text,
  created_at timestamptz default now()
);

create table if not exists meal_plan (
  id uuid primary key default gen_random_uuid(),
  day text not null unique,
  recipe_id uuid references recipes(id) on delete set null,
  note text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists pantry (
  id uuid primary key default gen_random_uuid(),
  item text not null,
  category text default 'Pantry',
  quantity text default '',
  created_at timestamptz default now()
);

-- Starter data
insert into recipes (name, category, protein, method, prep_time, cook_time, servings, budget, estimated_cost, kid_rating, leftover_rating, freezer_friendly, favorite, ingredients, instructions, sides, tags)
values
('Slow Cooker Mississippi Pot Roast','Comfort Food','Beef','Slow Cooker','10 min','8 hr',8,'$$',28,5,5,true,true,'["3–4 lb chuck roast","1 packet ranch seasoning","1 packet au jus gravy mix","1 stick butter","6 pepperoncini peppers"]','["Place roast in slow cooker.","Sprinkle seasoning packets over top.","Add butter and pepperoncini.","Cook on low 8 hours.","Shred and serve."]','["Mashed potatoes","Green beans","Egg noodles"]','["crockpot","beef","family favorite"]'),
('One-Pot Cheeseburger Pasta','Pasta','Beef','Stovetop','10 min','20 min',6,'$',15,5,4,false,true,'["1 lb ground beef","1 small onion","2 cups beef broth","2 cups milk","12 oz pasta shells","2 cups cheddar cheese"]','["Brown beef and onion.","Add broth, milk, and pasta.","Simmer until pasta is tender.","Stir in cheese."]','["Broccoli","Side salad","Garlic bread"]','["cheap","30-minute","beef","pasta"]'),
('Creamy Chicken & Rice Casserole','Casserole','Chicken','Oven','10 min','1 hr',8,'$',18,5,5,true,true,'["2 cups instant rice","2 cups chicken broth","2 cans cream of chicken soup","2 cups cooked chicken","1 cup sour cream","2 cups cheddar cheese"]','["Mix ingredients except half the cheese.","Pour into greased 9x13 pan.","Bake covered at 350°F for 45 minutes.","Top with cheese and bake 15 more minutes."]','["Green beans","Rolls","Side salad"]','["cheap","freezer","chicken","casserole"]'),
('Street Tacos','Mexican','Beef or Chicken','Stovetop','15 min','15 min',6,'$',20,5,4,true,true,'["2 lb seasoned meat","Corn tortillas","Diced onion","Cilantro","Limes","Cotija cheese"]','["Cook meat.","Warm tortillas.","Top with onion, cilantro, lime, and cheese."]','["Mexican rice","Refried beans","Chips and salsa"]','["mexican","cheap","30-minute"]')
on conflict do nothing;

insert into meal_plan (day) values
('Monday'),('Tuesday'),('Wednesday'),('Thursday'),('Friday'),('Saturday'),('Sunday')
on conflict (day) do nothing;

insert into pantry (item, category, quantity) values
('Rice','Pantry','1 bag'),('Pasta','Pantry','2 boxes'),('Chicken broth','Pantry','2 cartons'),('Ground beef','Freezer','2 lb'),('Chicken breast','Freezer','1 pack')
on conflict do nothing;

-- For personal use, leave RLS off or add authentication-specific policies later.
