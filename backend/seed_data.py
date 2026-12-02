"""
Seed Data Generator for Food Redistribution Network
Pre-seeds realistic urban entities:
- 10+ Food Donors (Hotels, Restaurants, Bakeries, Supermarkets, Caterers)
- 8+ Recipients (Shelters, Community Kitchens, Orphanages, Senior Care)
- 6+ Delivery Volunteers (E-Bikes, Scooters, Cars, Insulated Vans, Refrigerated Trucks)
- 16+ Active Surplus Food Batches with diverse categories, storage needs, and expiry windows.
"""

from datetime import datetime, timezone, timedelta

# Center coordinates: 12.9716, 77.5946 (Metro Urban Zone)
DEFAULT_DONORS = [
    {
        "id": "don_1",
        "name": "The Grand Orchid Hotel",
        "donor_type": "Luxury Hotel & Banquets",
        "address": "14 MG Road, Central Business District",
        "lat": 12.9734,
        "lon": 77.6075,
        "contact_phone": "+91 98450 11021"
    },
    {
        "id": "don_2",
        "name": "Spice Route Gourmet",
        "donor_type": "Fine Dining Restaurant",
        "address": "88 100ft Road, Indiranagar",
        "lat": 12.9784,
        "lon": 77.6408,
        "contact_phone": "+91 98450 22032"
    },
    {
        "id": "don_3",
        "name": "Artisan Crust Bakery",
        "donor_type": "Bakery & Patisserie",
        "address": "42 12th Main, HAL 2nd Stage",
        "lat": 12.9692,
        "lon": 77.6450,
        "contact_phone": "+91 98450 33043"
    },
    {
        "id": "don_4",
        "name": "FreshHarvest Supermarket",
        "donor_type": "Grocery & Produce Market",
        "address": "77 5th Block, Koramangala",
        "lat": 12.9352,
        "lon": 77.6245,
        "contact_phone": "+91 98450 44054"
    },
    {
        "id": "don_5",
        "name": "Royal Feast Convention Center",
        "donor_type": "Event Caterer",
        "address": "21 Bellary Road, Hebbal",
        "lat": 13.0358,
        "lon": 77.5970,
        "contact_phone": "+91 98450 55065"
    },
    {
        "id": "don_6",
        "name": "Green Earth Organic Cafe",
        "donor_type": "Vegan/Organic Cafe",
        "address": "15 Church Street",
        "lat": 12.9750,
        "lon": 77.6050,
        "contact_phone": "+91 98450 66076"
    },
    {
        "id": "don_7",
        "name": "Coastal Catch Seafood Diner",
        "donor_type": "Seafood Specialty Diner",
        "address": "33 4th Block, Jayanagar",
        "lat": 12.9290,
        "lon": 77.5830,
        "contact_phone": "+91 98450 77087"
    },
    {
        "id": "don_8",
        "name": "Daily Bread & Confectionery",
        "donor_type": "Commercial Bakery",
        "address": "90 Sampige Road, Malleshwaram",
        "lat": 13.0035,
        "lon": 77.5710,
        "contact_phone": "+91 98450 88098"
    },
    {
        "id": "don_9",
        "name": "Metro Tech Cafeteria (Campus A)",
        "donor_type": "Corporate Cafeteria",
        "address": "Outer Ring Road, Bellandur",
        "lat": 12.9260,
        "lon": 77.6762,
        "contact_phone": "+91 98450 99109"
    },
    {
        "id": "don_10",
        "name": "Bawarchi Catering Services",
        "donor_type": "Wedding & Party Caterer",
        "address": "12 Bannerghatta Main Road",
        "lat": 12.9120,
        "lon": 77.5990,
        "contact_phone": "+91 98451 00210"
    },
    {
        "id": "don_11",
        "name": "FarmFresh Dairy Mart",
        "donor_type": "Dairy & Milk Outlet",
        "address": "55 Commercial Street",
        "lat": 12.9822,
        "lon": 77.6110,
        "contact_phone": "+91 98451 11321"
    }
]

DEFAULT_RECIPIENTS = [
    {
        "id": "rec_1",
        "name": "Hope Haven Shelter for Homeless",
        "recipient_type": "Night Shelter",
        "address": "22 Shivajinagar Circle",
        "lat": 12.9855,
        "lon": 77.6040,
        "total_capacity_kg": 60.0,
        "remaining_demand_kg": 45.0,
        "has_cold_storage": True,
        "dietary_restriction": "none",
        "urgent_request": True,
        "contact_person": "Sister Mary"
    },
    {
        "id": "rec_2",
        "name": "City Seva Community Kitchen",
        "recipient_type": "Community Soup Kitchen",
        "address": "10 Ulsoor Lake Road",
        "lat": 12.9810,
        "lon": 77.6190,
        "total_capacity_kg": 80.0,
        "remaining_demand_kg": 70.0,
        "has_cold_storage": True,
        "dietary_restriction": "vegetarian",
        "urgent_request": False,
        "contact_person": "Ramesh Patel"
    },
    {
        "id": "rec_3",
        "name": "St. Jude Youth & Children Home",
        "recipient_type": "Children Shelter",
        "address": "45 Victoria Road, Richmond Town",
        "lat": 12.9630,
        "lon": 77.6120,
        "total_capacity_kg": 40.0,
        "remaining_demand_kg": 35.0,
        "has_cold_storage": False,
        "dietary_restriction": "none",
        "urgent_request": True,
        "contact_person": "Father Thomas"
    },
    {
        "id": "rec_4",
        "name": "Sunrise Elder Care Foundation",
        "recipient_type": "Senior Assisted Living",
        "address": "19 7th Cross, Malleshwaram",
        "lat": 13.0010,
        "lon": 77.5680,
        "total_capacity_kg": 35.0,
        "remaining_demand_kg": 25.0,
        "has_cold_storage": True,
        "dietary_restriction": "vegetarian",
        "urgent_request": False,
        "contact_person": "Dr. Sunita Rao"
    },
    {
        "id": "rec_5",
        "name": "Aasha Migrant Food Distribution Hub",
        "recipient_type": "Emergency Relief Camp",
        "address": "3rd Main, Ejipura",
        "lat": 12.9380,
        "lon": 77.6320,
        "total_capacity_kg": 100.0,
        "remaining_demand_kg": 85.0,
        "has_cold_storage": False,
        "dietary_restriction": "none",
        "urgent_request": True,
        "contact_person": "Imran Khan"
    },
    {
        "id": "rec_6",
        "name": "Harmony House Rehabilitation Center",
        "recipient_type": "Transitional Care",
        "address": "52 8th Block, Koramangala",
        "lat": 12.9395,
        "lon": 77.6190,
        "total_capacity_kg": 50.0,
        "remaining_demand_kg": 30.0,
        "has_cold_storage": True,
        "dietary_restriction": "none",
        "urgent_request": False,
        "contact_person": "Anita Verghese"
    },
    {
        "id": "rec_7",
        "name": "Annapoorna Mother & Child Shelter",
        "recipient_type": "Maternal Shelter",
        "address": "67 Kanakapura Road, Jayanagar",
        "lat": 12.9220,
        "lon": 77.5790,
        "total_capacity_kg": 45.0,
        "remaining_demand_kg": 40.0,
        "has_cold_storage": True,
        "dietary_restriction": "vegetarian",
        "urgent_request": False,
        "contact_person": "Meenakshi Sundaram"
    },
    {
        "id": "rec_8",
        "name": "Mercy Outreach Kitchen",
        "recipient_type": "Street Meal Outreach",
        "address": "81 Mysore Road, City Market",
        "lat": 12.9650,
        "lon": 77.5750,
        "total_capacity_kg": 75.0,
        "remaining_demand_kg": 60.0,
        "has_cold_storage": False,
        "dietary_restriction": "none",
        "urgent_request": True,
        "contact_person": "Brother Joseph"
    }
]

DEFAULT_VOLUNTEERS = [
    {
        "id": "vol_1",
        "name": "Alex Mercer",
        "vehicle_type": "Cargo E-Bike",
        "max_capacity_kg": 35.0,
        "lat": 12.9710,
        "lon": 77.6150,
        "is_available": True,
        "phone": "+91 99001 11223"
    },
    {
        "id": "vol_2",
        "name": "Priya Sharma",
        "vehicle_type": "Electric Scooter",
        "max_capacity_kg": 30.0,
        "lat": 12.9750,
        "lon": 77.6350,
        "is_available": True,
        "phone": "+91 99002 22334"
    },
    {
        "id": "vol_3",
        "name": "Carlos Gomez",
        "vehicle_type": "Insulated Delivery Van",
        "max_capacity_kg": 180.0,
        "lat": 12.9450,
        "lon": 77.6200,
        "is_available": True,
        "phone": "+91 99003 33445"
    },
    {
        "id": "vol_4",
        "name": "Fatima Zahra",
        "vehicle_type": "Compact Hatchback",
        "max_capacity_kg": 75.0,
        "lat": 12.9900,
        "lon": 77.5850,
        "is_available": True,
        "phone": "+91 99004 44556"
    },
    {
        "id": "vol_5",
        "name": "David Chen",
        "vehicle_type": "Refrigerated Van",
        "max_capacity_kg": 320.0,
        "lat": 12.9600,
        "lon": 77.6300,
        "is_available": True,
        "phone": "+91 99005 55667"
    },
    {
        "id": "vol_6",
        "name": "Ananya Kulkarni",
        "vehicle_type": "Two-Wheeler with Carrier Box",
        "max_capacity_kg": 25.0,
        "lat": 12.9300,
        "lon": 77.5900,
        "is_available": True,
        "phone": "+91 99006 66778"
    }
]

# Initial active food batches
DEFAULT_BATCHES = [
    {
        "id": "bat_1",
        "donor_id": "don_1",
        "donor_name": "The Grand Orchid Hotel",
        "food_name": "Buffet Curry & Rice Platter",
        "food_category": "cooked_meal",
        "quantity_kg": 24.0,
        "estimated_servings": 60,
        "dietary_tag": "non_veg",
        "storage_requirement": "hot",
        "hours_remaining": 2.2,
        "total_shelf_life_hours": 4.0,
        "donor_lat": 12.9734,
        "donor_lon": 77.6075,
        "status": "available"
    },
    {
        "id": "bat_2",
        "donor_id": "don_2",
        "donor_name": "Spice Route Gourmet",
        "food_name": "Paneer Makhani & Jeera Rice",
        "food_category": "cooked_meal",
        "quantity_kg": 18.0,
        "estimated_servings": 45,
        "dietary_tag": "veg",
        "storage_requirement": "hot",
        "hours_remaining": 1.8,
        "total_shelf_life_hours": 4.0,
        "donor_lat": 12.9784,
        "donor_lon": 77.6408,
        "status": "available"
    },
    {
        "id": "bat_3",
        "donor_id": "don_3",
        "donor_name": "Artisan Crust Bakery",
        "food_name": "Fresh Sourdough & Croissants",
        "food_category": "bakery",
        "quantity_kg": 15.0,
        "estimated_servings": 40,
        "dietary_tag": "veg",
        "storage_requirement": "ambient",
        "hours_remaining": 14.0,
        "total_shelf_life_hours": 24.0,
        "donor_lat": 12.9692,
        "donor_lon": 77.6450,
        "status": "available"
    },
    {
        "id": "bat_4",
        "donor_id": "don_4",
        "donor_name": "FreshHarvest Supermarket",
        "food_name": "Assorted Organic Greens & Apples",
        "food_category": "produce",
        "quantity_kg": 32.0,
        "estimated_servings": 80,
        "dietary_tag": "vegan",
        "storage_requirement": "chilled",
        "hours_remaining": 7.5,
        "total_shelf_life_hours": 36.0,
        "donor_lat": 12.9352,
        "donor_lon": 77.6245,
        "status": "available"
    },
    {
        "id": "bat_5",
        "donor_id": "don_5",
        "donor_name": "Royal Feast Convention Center",
        "food_name": "Vegetable Biryani & Dal Makhani",
        "food_category": "cooked_meal",
        "quantity_kg": 45.0,
        "estimated_servings": 110,
        "dietary_tag": "veg",
        "storage_requirement": "hot",
        "hours_remaining": 2.5,
        "total_shelf_life_hours": 5.0,
        "donor_lat": 13.0358,
        "donor_lon": 77.5970,
        "status": "available"
    },
    {
        "id": "bat_6",
        "donor_id": "don_6",
        "donor_name": "Green Earth Organic Cafe",
        "food_name": "Quinoa Veggie Salad Bowls",
        "food_category": "cooked_meal",
        "quantity_kg": 12.0,
        "estimated_servings": 30,
        "dietary_tag": "vegan",
        "storage_requirement": "chilled",
        "hours_remaining": 3.5,
        "total_shelf_life_hours": 8.0,
        "donor_lat": 12.9750,
        "donor_lon": 77.6050,
        "status": "available"
    },
    {
        "id": "bat_7",
        "donor_id": "don_7",
        "donor_name": "Coastal Catch Seafood Diner",
        "food_name": "Fish Curry with Steamed Rice",
        "food_category": "cooked_meal",
        "quantity_kg": 16.0,
        "estimated_servings": 38,
        "dietary_tag": "non_veg",
        "storage_requirement": "hot",
        "hours_remaining": 1.5,
        "total_shelf_life_hours": 3.5,
        "donor_lat": 12.9290,
        "donor_lon": 77.5830,
        "status": "available"
    },
    {
        "id": "bat_8",
        "donor_id": "don_8",
        "donor_name": "Daily Bread & Confectionery",
        "food_name": "Whole Wheat Loaves & Buns",
        "food_category": "bakery",
        "quantity_kg": 20.0,
        "estimated_servings": 50,
        "dietary_tag": "veg",
        "storage_requirement": "ambient",
        "hours_remaining": 18.0,
        "total_shelf_life_hours": 30.0,
        "donor_lat": 13.0035,
        "donor_lon": 77.5710,
        "status": "available"
    },
    {
        "id": "bat_9",
        "donor_id": "don_9",
        "donor_name": "Metro Tech Cafeteria (Campus A)",
        "food_name": "South Indian Sambar, Rice & Kootu",
        "food_category": "cooked_meal",
        "quantity_kg": 35.0,
        "estimated_servings": 85,
        "dietary_tag": "veg",
        "storage_requirement": "hot",
        "hours_remaining": 2.0,
        "total_shelf_life_hours": 4.5,
        "donor_lat": 12.9260,
        "donor_lon": 77.6762,
        "status": "available"
    },
    {
        "id": "bat_10",
        "donor_id": "don_10",
        "donor_name": "Bawarchi Catering Services",
        "food_name": "Chicken Tikka Biryani & Raita",
        "food_category": "cooked_meal",
        "quantity_kg": 30.0,
        "estimated_servings": 75,
        "dietary_tag": "non_veg",
        "storage_requirement": "hot",
        "hours_remaining": 2.4,
        "total_shelf_life_hours": 5.0,
        "donor_lat": 12.9120,
        "donor_lon": 77.5990,
        "status": "available"
    },
    {
        "id": "bat_11",
        "donor_id": "don_11",
        "donor_name": "FarmFresh Dairy Mart",
        "food_name": "Pasteurized Milk & Cottage Cheese",
        "food_category": "dairy",
        "quantity_kg": 22.0,
        "estimated_servings": 55,
        "dietary_tag": "veg",
        "storage_requirement": "chilled",
        "hours_remaining": 5.0,
        "total_shelf_life_hours": 24.0,
        "donor_lat": 12.9822,
        "donor_lon": 77.6110,
        "status": "available"
    },
    {
        "id": "bat_12",
        "donor_id": "don_1",
        "donor_name": "The Grand Orchid Hotel",
        "food_name": "Continental Pasta Alfredo & Rolls",
        "food_category": "cooked_meal",
        "quantity_kg": 14.0,
        "estimated_servings": 35,
        "dietary_tag": "veg",
        "storage_requirement": "hot",
        "hours_remaining": 3.0,
        "total_shelf_life_hours": 4.5,
        "donor_lat": 12.9734,
        "donor_lon": 77.6075,
        "status": "available"
    },
    {
        "id": "bat_13",
        "donor_id": "don_4",
        "donor_name": "FreshHarvest Supermarket",
        "food_name": "Packaged Whole Grain Cereals & Oats",
        "food_category": "packaged",
        "quantity_kg": 28.0,
        "estimated_servings": 70,
        "dietary_tag": "vegan",
        "storage_requirement": "ambient",
        "hours_remaining": 48.0,
        "total_shelf_life_hours": 120.0,
        "donor_lat": 12.9352,
        "donor_lon": 77.6245,
        "status": "available"
    },
    {
        "id": "bat_14",
        "donor_id": "don_3",
        "donor_name": "Artisan Crust Bakery",
        "food_name": "Muffins & Fruit Danish Pastries",
        "food_category": "bakery",
        "quantity_kg": 11.0,
        "estimated_servings": 28,
        "dietary_tag": "veg",
        "storage_requirement": "ambient",
        "hours_remaining": 8.0,
        "total_shelf_life_hours": 20.0,
        "donor_lat": 12.9692,
        "donor_lon": 77.6450,
        "status": "available"
    }
]
