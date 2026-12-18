// server.ts
import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

// backend/config/db.ts
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
var memoryServer = null;
var connectionMode = "disconnected";
async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  const configuredUri = process.env.MONGODB_URI?.trim();
  if (configuredUri) {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 8e3
    });
    connectionMode = "external";
    return;
  }
  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: "tripwise"
    }
  });
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  connectionMode = "embedded";
}
function getDatabaseStatus() {
  return {
    connected: mongoose.connection.readyState === 1,
    mode: connectionMode,
    dbName: mongoose.connection.name || "tripwise"
  };
}

// backend/models/Destination.ts
import mongoose2, { Schema } from "mongoose";
var AttractionSchema = new Schema(
  {
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["nature", "heritage", "adventure", "culture", "food", "shopping", "relaxation"],
      required: true
    },
    zone: { type: String, required: true },
    estimatedCost: { type: Number, required: true, min: 0 },
    durationHours: { type: Number, required: true, min: 0.5 },
    bestTime: { type: String, required: true },
    description: { type: String, required: true }
  },
  { _id: false }
);
var CostTierSchema = new Schema(
  {
    accommodationPerNight: { type: Number, required: true },
    foodPerDay: { type: Number, required: true },
    localTransportPerDay: { type: Number, required: true },
    sightseeingPerDay: { type: Number, required: true }
  },
  { _id: false }
);
var HubTransportSchema = new Schema(
  {
    origin: { type: String, required: true },
    trainCostRoundTrip: { type: Number, required: true },
    busCostRoundTrip: { type: Number, required: true },
    flightCostRoundTrip: { type: Number, required: true },
    durationHoursTrain: { type: Number, required: true },
    durationHoursBus: { type: Number, required: true },
    durationHoursFlight: { type: Number, required: true }
  },
  { _id: false }
);
var DestinationSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, index: true },
    state: { type: String, required: true },
    region: { type: String, enum: ["North", "South", "West", "East"], required: true, index: true },
    category: {
      type: String,
      enum: ["coastal", "mountain", "heritage", "backwaters", "spiritual"],
      required: true,
      index: true
    },
    tagline: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String },
    accentTone: { type: String, default: "#0369A1" },
    bestTimeToVisit: { type: String, required: true },
    avoidMonths: { type: String, required: true },
    climateSeasonNote: { type: String, required: true },
    idealDurationDays: {
      min: { type: Number, required: true },
      max: { type: Number, required: true }
    },
    costPerDay: {
      budget: { type: CostTierSchema, required: true },
      standard: { type: CostTierSchema, required: true },
      comfort: { type: CostTierSchema, required: true }
    },
    baseTransportFromHubs: { type: [HubTransportSchema], default: [] },
    attractions: { type: [AttractionSchema], default: [] },
    culturalInfo: { type: String, required: true },
    localExperiences: { type: [String], default: [] },
    transportGuidance: { type: String, required: true },
    precautions: { type: [String], default: [] },
    packingTags: { type: [String], default: [] },
    popularityScore: { type: Number, default: 85 }
  },
  { timestamps: true }
);
DestinationSchema.index({ name: "text", state: "text", tagline: "text", description: "text" });
var Destination = mongoose2.models.Destination || mongoose2.model("Destination", DestinationSchema);

// backend/data/seedDestinations.ts
var SEED_DESTINATIONS = [
  {
    slug: "goa",
    name: "Goa",
    state: "Goa",
    region: "West",
    category: "coastal",
    tagline: "Laterite forts, palm-fringed South coves, and Konkani coastal heritage",
    description: "Goa blends serene southern beaches like Palolem and Agonda with UNESCO-listed Old Goa churches, spice plantations in Ponda, and vibrant coastal cuisine.",
    imageUrl: "/src/assets/images/dest_goa_coast_1797583436086.jpg",
    accentTone: "#0369A1",
    bestTimeToVisit: "November to February",
    avoidMonths: "July to August (heavy monsoon swells)",
    climateSeasonNote: "Warm coastal breezes (22\xB0C\u201332\xB0C in winter, humid 34\xB0C in April\u2013May, lush monsoon June\u2013September).",
    idealDurationDays: { min: 3, max: 5 },
    costPerDay: {
      budget: { accommodationPerNight: 1100, foodPerDay: 650, localTransportPerDay: 450, sightseeingPerDay: 350 },
      standard: { accommodationPerNight: 2800, foodPerDay: 1300, localTransportPerDay: 700, sightseeingPerDay: 750 },
      comfort: { accommodationPerNight: 6200, foodPerDay: 2400, localTransportPerDay: 1500, sightseeingPerDay: 1600 }
    },
    baseTransportFromHubs: [
      { origin: "Bengaluru", trainCostRoundTrip: 1200, busCostRoundTrip: 1700, flightCostRoundTrip: 6200, durationHoursTrain: 13, durationHoursBus: 12, durationHoursFlight: 1.2 },
      { origin: "Mumbai", trainCostRoundTrip: 1100, busCostRoundTrip: 1600, flightCostRoundTrip: 5800, durationHoursTrain: 9, durationHoursBus: 11, durationHoursFlight: 1.1 },
      { origin: "Hyderabad", trainCostRoundTrip: 1400, busCostRoundTrip: 2100, flightCostRoundTrip: 6800, durationHoursTrain: 16, durationHoursBus: 14, durationHoursFlight: 1.3 },
      { origin: "Delhi", trainCostRoundTrip: 2600, busCostRoundTrip: 4200, flightCostRoundTrip: 10800, durationHoursTrain: 28, durationHoursBus: 34, durationHoursFlight: 2.5 },
      { origin: "Chennai", trainCostRoundTrip: 1650, busCostRoundTrip: 2300, flightCostRoundTrip: 7200, durationHoursTrain: 18, durationHoursBus: 17, durationHoursFlight: 1.5 }
    ],
    attractions: [
      { name: "Chapora Fort & Vagator Cliff Walk", category: "heritage", zone: "North Coast", estimatedCost: 100, durationHours: 2, bestTime: "Late afternoon", description: "17th-century laterite hilltop fort overlooking the Chapora river mouth." },
      { name: "Fontainhas Latin Quarter Walk", category: "culture", zone: "Panjim & Old Goa", estimatedCost: 250, durationHours: 2.5, bestTime: "Morning", description: "Ochre and indigo Portuguese-era lanes, heritage bakeries, and galleries." },
      { name: "Basilica of Bom Jesus & Se Cathedral", category: "heritage", zone: "Panjim & Old Goa", estimatedCost: 150, durationHours: 2, bestTime: "Morning", description: "16th-century UNESCO baroque architecture in Old Goa." },
      { name: "Sahakari Spice Plantation Tour", category: "food", zone: "Ponda Hinterland", estimatedCost: 600, durationHours: 3, bestTime: "Midday", description: "Guided walk through cardamom, pepper, and vanilla groves with traditional Goan thali." },
      { name: "Palolem Cove & Kayak Sunrise", category: "adventure", zone: "South Coast", estimatedCost: 700, durationHours: 3, bestTime: "Sunrise", description: "Calm crescent bay ideal for morning sea kayaking and coastal swimming." },
      { name: "Agonda Beach Sunset & Quiet Shacks", category: "relaxation", zone: "South Coast", estimatedCost: 400, durationHours: 2.5, bestTime: "Sunset", description: "Protected turtle nesting shoreline with uncrowded beachfront dining." },
      { name: "Dudhsagar Jeep & Spice Trail", category: "adventure", zone: "Mollem East", estimatedCost: 1650, durationHours: 5, bestTime: "Morning", description: "Forest reserve safari to the four-tiered waterfall on the Goa\u2013Karnataka border." },
      { name: "Mapusa Friday Market & Local Eats", category: "shopping", zone: "North Coast", estimatedCost: 450, durationHours: 2, bestTime: "Morning", description: "Local cashews, Goan chorizo, kokum syrup, and hand-painted azulejos tiles." }
    ],
    culturalInfo: "Goan culture fuses Konkani hospitality with Indo-Portuguese architecture, susegad (unhurried living), and seafood-rich coastal cuisine.",
    localExperiences: ["Fish curry rice at a Panjim khanaval", "Sunset ferry across the Mandovi river", "E-bike tour of Divar Island"],
    transportGuidance: "Renting a geared scooter (~\u20B9400/day) is the most economical way to move between North and South zones; Kadamba EV buses connect Panjim, Margao, and beaches.",
    precautions: ["Carry an original driving license when renting two-wheelers", "Heed red flags on beaches during rough surf", "Use official prepaid taxi counters at Dabolim/Mopa airports"],
    packingTags: ["coastal", "humid", "beach", "scooter-friendly"],
    popularityScore: 95
  },
  {
    slug: "ooty",
    name: "Ooty",
    state: "Tamil Nadu",
    region: "South",
    category: "mountain",
    tagline: "Misty Nilgiri tea ridges, heritage toy train, and eucalyptus pine valleys",
    description: "Perched at 2,240 meters in the Nilgiri Biosphere, Ooty offers cool mountain air, colonial botanical gardens, fragrant tea estates, and the scenic Nilgiri Mountain Railway.",
    imageUrl: "/src/assets/images/dest_ooty_hills_1797583435674.jpg",
    accentTone: "#0F766E",
    bestTimeToVisit: "October to June",
    avoidMonths: "July to August (heavy hill fog and landslides)",
    climateSeasonNote: "Crisp mountain air year-round (10\xB0C\u201322\xB0C); winter nights drop to 5\xB0C\u20138\xB0C.",
    idealDurationDays: { min: 2, max: 4 },
    costPerDay: {
      budget: { accommodationPerNight: 950, foodPerDay: 550, localTransportPerDay: 500, sightseeingPerDay: 300 },
      standard: { accommodationPerNight: 2400, foodPerDay: 1100, localTransportPerDay: 850, sightseeingPerDay: 650 },
      comfort: { accommodationPerNight: 5200, foodPerDay: 2e3, localTransportPerDay: 1600, sightseeingPerDay: 1200 }
    },
    baseTransportFromHubs: [
      { origin: "Bengaluru", trainCostRoundTrip: 950, busCostRoundTrip: 1200, flightCostRoundTrip: 5600, durationHoursTrain: 8.5, durationHoursBus: 7.5, durationHoursFlight: 2.5 },
      { origin: "Chennai", trainCostRoundTrip: 1100, busCostRoundTrip: 1500, flightCostRoundTrip: 5900, durationHoursTrain: 11, durationHoursBus: 10.5, durationHoursFlight: 2.5 },
      { origin: "Hyderabad", trainCostRoundTrip: 1700, busCostRoundTrip: 2400, flightCostRoundTrip: 7600, durationHoursTrain: 17, durationHoursBus: 15, durationHoursFlight: 3 },
      { origin: "Mumbai", trainCostRoundTrip: 2400, busCostRoundTrip: 3400, flightCostRoundTrip: 9400, durationHoursTrain: 26, durationHoursBus: 24, durationHoursFlight: 3.5 },
      { origin: "Delhi", trainCostRoundTrip: 3200, busCostRoundTrip: 4800, flightCostRoundTrip: 11500, durationHoursTrain: 38, durationHoursBus: 42, durationHoursFlight: 4 }
    ],
    attractions: [
      { name: "Nilgiri Mountain Railway Toy Train Ride", category: "heritage", zone: "Coonoor Corridor", estimatedCost: 350, durationHours: 2.5, bestTime: "Morning", description: "UNESCO rack-and-pinion steam/diesel train climbing through 16 tunnels and tea slopes." },
      { name: "Doddabetta Peak & Ridge Trail", category: "nature", zone: "Ooty Central", estimatedCost: 120, durationHours: 2, bestTime: "Early morning", description: "Highest Nilgiri summit at 2,637m with panoramic views across the Moyar gorge." },
      { name: "Government Botanical Garden", category: "nature", zone: "Ooty Central", estimatedCost: 150, durationHours: 2, bestTime: "Morning", description: "55-acre terraced garden established in 1848 featuring a 20-million-year-old fossilized tree." },
      { name: "Highfield Tea Factory & Estate Tasting", category: "food", zone: "Coonoor Corridor", estimatedCost: 250, durationHours: 2, bestTime: "Afternoon", description: "Orthodox Nilgiri tea processing walkthrough and fresh whole-leaf tasting." },
      { name: "Pykara Falls & Pine Forest Walk", category: "adventure", zone: "Pykara West", estimatedCost: 400, durationHours: 3.5, bestTime: "Morning", description: "Quiet forest trail through tall pine groves leading to cascading Pykara waters." },
      { name: "Avalanche Lake Shola Trek", category: "adventure", zone: "Emerald Valley", estimatedCost: 850, durationHours: 4, bestTime: "Morning", description: "Guided jeep and walking trail inside Upper Bhavani shola-grassland sanctuary." },
      { name: "Charing Cross Handmade Chocolate & Spice Bazaar", category: "shopping", zone: "Ooty Central", estimatedCost: 400, durationHours: 1.5, bestTime: "Evening", description: "Local dark chocolates, eucalyptus oil, and Toda embroidered shawls." }
    ],
    culturalInfo: "Home to indigenous Toda and Badaga communities alongside heritage tea planters; known for Toda geometric textiles and Nilgiri frost-tea.",
    localExperiences: ["Warm varkey biscuits with cardamom tea", "Coonoor heritage caf\xE9 lunch", "Early mist walk around Emerald Lake"],
    transportGuidance: "Book Toy Train tickets early via IRCTC; within Ooty, shared TNSTC hill buses and pre-negotiated half-day cabs work reliably across Coonoor and Pykara.",
    precautions: ["Pack warm layers even in summer evenings", "Avoid driving hairpin bends after dark in dense fog", "Plastic water bottles are restricted inside Nilgiri forest zones"],
    packingTags: ["mountain", "cool-weather", "walking", "rain-ready"],
    popularityScore: 92
  },
  {
    slug: "jaipur",
    name: "Jaipur",
    state: "Rajasthan",
    region: "North",
    category: "heritage",
    tagline: "Pink sandstone stepwells, hilltop forts, and block-print artisan bazaars",
    description: "Rajasthan\u2019s capital pairs grand hilltop fortifications like Amber and Nahargarh with astronomy at Jantar Mantar, quiet stepwells, and thriving craft guilds.",
    imageUrl: "/src/assets/images/dest_jaipur_palace_1797583436259.jpg",
    accentTone: "#B45309",
    bestTimeToVisit: "October to March",
    avoidMonths: "May to June (extreme desert heat > 42\xB0C)",
    climateSeasonNote: "Pleasant dry winter days (12\xB0C\u201325\xB0C); hot afternoons April\u2013June.",
    idealDurationDays: { min: 2, max: 4 },
    costPerDay: {
      budget: { accommodationPerNight: 900, foodPerDay: 550, localTransportPerDay: 450, sightseeingPerDay: 450 },
      standard: { accommodationPerNight: 2500, foodPerDay: 1150, localTransportPerDay: 750, sightseeingPerDay: 900 },
      comfort: { accommodationPerNight: 6e3, foodPerDay: 2300, localTransportPerDay: 1400, sightseeingPerDay: 1600 }
    },
    baseTransportFromHubs: [
      { origin: "Delhi", trainCostRoundTrip: 900, busCostRoundTrip: 1100, flightCostRoundTrip: 4800, durationHoursTrain: 4.5, durationHoursBus: 5.5, durationHoursFlight: 1 },
      { origin: "Mumbai", trainCostRoundTrip: 1500, busCostRoundTrip: 2200, flightCostRoundTrip: 6500, durationHoursTrain: 16, durationHoursBus: 19, durationHoursFlight: 1.7 },
      { origin: "Bengaluru", trainCostRoundTrip: 2400, busCostRoundTrip: 3800, flightCostRoundTrip: 8900, durationHoursTrain: 34, durationHoursBus: 36, durationHoursFlight: 2.6 },
      { origin: "Hyderabad", trainCostRoundTrip: 2100, busCostRoundTrip: 3200, flightCostRoundTrip: 7900, durationHoursTrain: 26, durationHoursBus: 28, durationHoursFlight: 2.2 },
      { origin: "Kolkata", trainCostRoundTrip: 2e3, busCostRoundTrip: 3400, flightCostRoundTrip: 8400, durationHoursTrain: 24, durationHoursBus: 30, durationHoursFlight: 2.3 }
    ],
    attractions: [
      { name: "Amber Fort & Panna Meena Stepwell", category: "heritage", zone: "Amber Hills", estimatedCost: 550, durationHours: 3.5, bestTime: "Morning", description: "Hillside Rajput-Mughal palace complex beside a geometric 16th-century stepwell." },
      { name: "Nahargarh Fort Sunset Ramparts", category: "nature", zone: "Amber Hills", estimatedCost: 200, durationHours: 2.5, bestTime: "Sunset", description: "Aravalli ridge fort offering panoramic dusk views over the Walled City." },
      { name: "Hawa Mahal & Jantar Mantar", category: "heritage", zone: "Walled City", estimatedCost: 450, durationHours: 2.5, bestTime: "Morning", description: "Honeycomb sandstone facade and UNESCO 18th-century astronomical instruments." },
      { name: "City Palace & Museum Courtyards", category: "culture", zone: "Walled City", estimatedCost: 700, durationHours: 2, bestTime: "Midday", description: "Royal pavilions showcasing Rajasthani textiles, arms, and miniature paintings." },
      { name: "Anokhi Museum of Hand Printing", category: "culture", zone: "Amber Hills", estimatedCost: 300, durationHours: 1.5, bestTime: "Afternoon", description: "Restored haveli demonstrating traditional Bagru and Sanganer wooden block printing." },
      { name: "Johari & Bapu Bazaar Craft Walk", category: "shopping", zone: "Walled City", estimatedCost: 500, durationHours: 2.5, bestTime: "Evening", description: "Lac bangles, juttis, blue pottery, and heritage sweet shops along pink arcades." },
      { name: "Old City Kachori & Lassi Heritage Trail", category: "food", zone: "Walled City", estimatedCost: 350, durationHours: 2, bestTime: "Morning", description: "Tasting pyaaz kachori, kulhad lassi, and ghewar in historic bazaar lanes." }
    ],
    culturalInfo: "Founded in 1727 on Vastu architectural principles; celebrated for meenakari jewelry, blue pottery, and folk music.",
    localExperiences: ["Morning heritage walk through Tripolia Bazaar", "Pottery workshop near Amer", "Dal baati churma thali dinner"],
    transportGuidance: "Jaipur Metro Pink Line connects Badi Chaupar in the Walled City efficiently; use app cabs or auto-rickshaws for Amber Fort.",
    precautions: ["Buy the composite Rajasthan monument ticket to save entry costs", "Dress modestly at temple complexes", "Stay hydrated and carry sun protection between 11 AM and 3 PM"],
    packingTags: ["heritage", "sunny", "walking", "modest-attire"],
    popularityScore: 93
  },
  {
    slug: "manali",
    name: "Manali",
    state: "Himachal Pradesh",
    region: "North",
    category: "mountain",
    tagline: "Cedar-lined Beas valley, snow-capped Solang ridges, and Old Manali cafes",
    description: "Set at 2,050 meters in the Kullu Valley, Manali offers alpine treks, rushing glacier streams, timber-stone Hadimba architecture, and gateway passes toward Lahaul.",
    imageUrl: "/src/assets/images/dest_manali_valley_1797583437519.jpg",
    accentTone: "#1D4ED8",
    bestTimeToVisit: "March to June & October to February (snow)",
    avoidMonths: "July to August (monsoon highway closures)",
    climateSeasonNote: "Crisp summers (10\xB0C\u201324\xB0C) and sub-zero snowy winters (-4\xB0C\u201310\xB0C) from December to February.",
    idealDurationDays: { min: 3, max: 6 },
    costPerDay: {
      budget: { accommodationPerNight: 1e3, foodPerDay: 600, localTransportPerDay: 550, sightseeingPerDay: 400 },
      standard: { accommodationPerNight: 2600, foodPerDay: 1200, localTransportPerDay: 950, sightseeingPerDay: 850 },
      comfort: { accommodationPerNight: 5800, foodPerDay: 2200, localTransportPerDay: 1800, sightseeingPerDay: 1600 }
    },
    baseTransportFromHubs: [
      { origin: "Delhi", trainCostRoundTrip: 1400, busCostRoundTrip: 2200, flightCostRoundTrip: 9800, durationHoursTrain: 14, durationHoursBus: 12, durationHoursFlight: 2 },
      { origin: "Chandigarh", trainCostRoundTrip: 800, busCostRoundTrip: 1200, flightCostRoundTrip: 7200, durationHoursTrain: 8, durationHoursBus: 7.5, durationHoursFlight: 1.5 },
      { origin: "Mumbai", trainCostRoundTrip: 2800, busCostRoundTrip: 4400, flightCostRoundTrip: 13500, durationHoursTrain: 30, durationHoursBus: 32, durationHoursFlight: 4.5 },
      { origin: "Bengaluru", trainCostRoundTrip: 3400, busCostRoundTrip: 5200, flightCostRoundTrip: 14800, durationHoursTrain: 42, durationHoursBus: 44, durationHoursFlight: 5 }
    ],
    attractions: [
      { name: "Hadimba Devi Cedar Temple & Van Vihar", category: "heritage", zone: "Old Manali", estimatedCost: 100, durationHours: 2, bestTime: "Morning", description: "1553 pagoda-roofed wooden shrine nestled inside towering deodar cedar woods." },
      { name: "Old Manali Bridge & Riverside Walk", category: "food", zone: "Old Manali", estimatedCost: 450, durationHours: 2.5, bestTime: "Afternoon", description: "Artisan bakeries, Himachali siddu eateries, and Manalsu river stone footpaths." },
      { name: "Jogini Waterfall Forest Hike", category: "adventure", zone: "Vashisht Ridge", estimatedCost: 150, durationHours: 3.5, bestTime: "Morning", description: "Scenic 3km orchard and pine trail rising above Vashisht hot springs." },
      { name: "Solang Valley Ridge & Cableway", category: "adventure", zone: "Solang & Atal", estimatedCost: 1100, durationHours: 4, bestTime: "Morning", description: "High-altitude alpine meadow for trekking, paragliding, and winter snow play." },
      { name: "Atal Tunnel & Sissu Waterfall Drive", category: "nature", zone: "Solang & Atal", estimatedCost: 950, durationHours: 4.5, bestTime: "Morning", description: "Cross beneath Rohtang into the dramatic Lahaul valley and Sissu lake." },
      { name: "Naggar Castle & Roerich Art Gallery", category: "culture", zone: "Kullu South", estimatedCost: 250, durationHours: 3, bestTime: "Afternoon", description: "15th-century kath-kuni stone-and-timber castle overlooking apple orchards." },
      { name: "Mall Road Woolens & Tibetan Monastery", category: "shopping", zone: "Manali Town", estimatedCost: 400, durationHours: 2, bestTime: "Evening", description: "Handwoven Kullu shawls, prayer wheels, and warm momos." }
    ],
    culturalInfo: "Kullu-Manali showcases kath-kuni seismic timber architecture, local wood-fired siddu bread, and Tibetan-Himachali mountain crafts.",
    localExperiences: ["Steamed Himachali siddu with ghee", "Thermal dip at Vashisht", "Apple orchard walk in Naggar"],
    transportGuidance: "Overnight HRTC Volvo buses from Delhi ISBT Kashmere Gate are cost-effective; local union cabs or shared jeeps serve Solang and Sissu.",
    precautions: ["Check Rohtang/Atal Tunnel weather advisories before departure", "Carry thermal base layers and waterproof trekking shoes", "Acclimatize slowly before ascending above 3,000m"],
    packingTags: ["mountain", "cold-weather", "trekking", "snow-possible"],
    popularityScore: 94
  },
  {
    slug: "alleppey",
    name: "Alleppey",
    state: "Kerala",
    region: "South",
    category: "backwaters",
    tagline: "Emerald palm canals, slow houseboat dawns, and Malabar spice kitchens",
    description: "Known as Alappuzha, this network of tranquil lagoons, Vembanad Lake canals, and paddy islands offers slow eco-travel by canoe, toddy-shop culinary traditions, and coastal sunsets.",
    imageUrl: "/src/assets/images/dest_alleppey_backwaters_1797583437046.jpg",
    accentTone: "#0F766E",
    bestTimeToVisit: "October to March",
    avoidMonths: "June to July (peak monsoon flooding risk)",
    climateSeasonNote: "Tropical humid coast (24\xB0C\u201332\xB0C); cool breezy mornings October\u2013February.",
    idealDurationDays: { min: 2, max: 4 },
    costPerDay: {
      budget: { accommodationPerNight: 1100, foodPerDay: 600, localTransportPerDay: 350, sightseeingPerDay: 500 },
      standard: { accommodationPerNight: 3e3, foodPerDay: 1150, localTransportPerDay: 650, sightseeingPerDay: 1100 },
      comfort: { accommodationPerNight: 7500, foodPerDay: 2100, localTransportPerDay: 1200, sightseeingPerDay: 2200 }
    },
    baseTransportFromHubs: [
      { origin: "Bengaluru", trainCostRoundTrip: 1200, busCostRoundTrip: 1800, flightCostRoundTrip: 5800, durationHoursTrain: 11.5, durationHoursBus: 12, durationHoursFlight: 2.2 },
      { origin: "Chennai", trainCostRoundTrip: 1150, busCostRoundTrip: 1700, flightCostRoundTrip: 5600, durationHoursTrain: 12.5, durationHoursBus: 13, durationHoursFlight: 2.2 },
      { origin: "Hyderabad", trainCostRoundTrip: 1800, busCostRoundTrip: 2800, flightCostRoundTrip: 7400, durationHoursTrain: 22, durationHoursBus: 21, durationHoursFlight: 2.6 },
      { origin: "Mumbai", trainCostRoundTrip: 2100, busCostRoundTrip: 3200, flightCostRoundTrip: 8200, durationHoursTrain: 24, durationHoursBus: 26, durationHoursFlight: 2.8 }
    ],
    attractions: [
      { name: "Shikara & Village Canoe Dawn Cruise", category: "nature", zone: "Kuttanad Canals", estimatedCost: 650, durationHours: 3, bestTime: "Sunrise", description: "Silent narrow-canal paddling past below-sea-level rice paddies and coir weavers." },
      { name: "Vembanad Lake Day Houseboat", category: "relaxation", zone: "Vembanad Lagoon", estimatedCost: 1400, durationHours: 5, bestTime: "Midday", description: "Traditional kettuvallam cruise with freshly cooked pearl spot fish and avial." },
      { name: "Marari Beach Quiet Shoreline", category: "relaxation", zone: "Mararikulam Coast", estimatedCost: 200, durationHours: 2.5, bestTime: "Sunset", description: "Clean palm-lined fishing village beach 11 km north of town." },
      { name: "Alappuzha Lighthouse & Sea Pier", category: "heritage", zone: "Town Coast", estimatedCost: 100, durationHours: 1.5, bestTime: "Late afternoon", description: "1862 coastal beacon and colonial iron pier ruins." },
      { name: "Coir Museum & Spice Market Walk", category: "culture", zone: "Town Coast", estimatedCost: 250, durationHours: 2, bestTime: "Morning", description: "Learn traditional coconut-fiber spinning and shop Malabar black pepper." },
      { name: "Kumarakom Bird Sanctuary Excursion", category: "nature", zone: "Vembanad Lagoon", estimatedCost: 450, durationHours: 3, bestTime: "Early morning", description: "Wetland boardwalk spotting kingfishers, herons, and migratory waterfowl." }
    ],
    culturalInfo: "Life in Kuttanad revolves around monsoon agriculture below sea level, vallam kali boat races, and coconut-tempered Kerala cuisine.",
    localExperiences: ["SWTD public ferry ride for \u20B920", "Appam and vegetable stew breakfast", "Coir-weaving village visit"],
    transportGuidance: "State Water Transport Department (SWTD) public ferries are an authentic \u20B920\u2013\u20B950 way to travel the canals; overnight sleeper trains connect directly to Alleppey.",
    precautions: ["Book eco-certified canoes/houseboats that manage waste responsibly", "Carry mosquito repellent for dusk canal edges", "Drink bottled or boiled water"],
    packingTags: ["tropical", "humid", "coastal", "lightweight"],
    popularityScore: 90
  },
  {
    slug: "rishikesh",
    name: "Rishikesh",
    state: "Uttarakhand",
    region: "North",
    category: "spiritual",
    tagline: "Emerald Ganga ghats, Himalayan foothills, and white-water rafting rapids",
    description: "Where the Ganga emerges from the Shivalik foothills, Rishikesh unites suspension bridges, quiet forested trails, river rafting, and evening Ganga Aarti rituals.",
    accentTone: "#0F766E",
    bestTimeToVisit: "September to November & February to May",
    avoidMonths: "July to August (rafting closed during monsoon)",
    climateSeasonNote: "Pleasant Himalayan foothill weather (14\xB0C\u201330\xB0C) except peak May heat and July rains.",
    idealDurationDays: { min: 2, max: 4 },
    costPerDay: {
      budget: { accommodationPerNight: 800, foodPerDay: 500, localTransportPerDay: 350, sightseeingPerDay: 500 },
      standard: { accommodationPerNight: 2200, foodPerDay: 950, localTransportPerDay: 650, sightseeingPerDay: 950 },
      comfort: { accommodationPerNight: 5e3, foodPerDay: 1800, localTransportPerDay: 1300, sightseeingPerDay: 1600 }
    },
    baseTransportFromHubs: [
      { origin: "Delhi", trainCostRoundTrip: 750, busCostRoundTrip: 1050, flightCostRoundTrip: 5200, durationHoursTrain: 5.5, durationHoursBus: 6, durationHoursFlight: 2 },
      { origin: "Mumbai", trainCostRoundTrip: 2100, busCostRoundTrip: 3500, flightCostRoundTrip: 9200, durationHoursTrain: 24, durationHoursBus: 28, durationHoursFlight: 3.5 },
      { origin: "Bengaluru", trainCostRoundTrip: 2900, busCostRoundTrip: 4600, flightCostRoundTrip: 11e3, durationHoursTrain: 38, durationHoursBus: 42, durationHoursFlight: 4 }
    ],
    attractions: [
      { name: "Triveni Ghat Evening Ganga Aarti", category: "culture", zone: "Riverfront Ghats", estimatedCost: 0, durationHours: 1.5, bestTime: "Sunset", description: "Sacred riverbank lamp ceremony accompanied by devotional chants." },
      { name: "Shivpuri to Laxman Jhula River Rafting", category: "adventure", zone: "Upper Ganga", estimatedCost: 900, durationHours: 3.5, bestTime: "Morning", description: "16 km Grade II\u2013III white-water rafting stretch through foothill gorges." },
      { name: "Neer Garh Waterfall Forest Trail", category: "nature", zone: "Tapovan Hills", estimatedCost: 100, durationHours: 2.5, bestTime: "Morning", description: "Stepped canyon cascades hidden above Tapovan." },
      { name: "Chaurasi Kutia (Beatles Ashram) Walk", category: "heritage", zone: "Swargashram", estimatedCost: 250, durationHours: 2, bestTime: "Afternoon", description: "Forest-enclosed meditation domes inside Rajaji National Park buffer." },
      { name: "Parmarth Niketan & Ram Jhula Walk", category: "culture", zone: "Swargashram", estimatedCost: 150, durationHours: 2, bestTime: "Evening", description: "Pedestrian river crossing lined with bookshops and herbal tea stalls." }
    ],
    culturalInfo: "A vegetarian, alcohol-free sanctuary town centered on yoga lineages, Garhwali hospitality, and river conservation.",
    localExperiences: ["Sunrise meditation by Vashishta Gufa", "Garhwali thali in Tapovan", "Walking across Ram Jhula at dawn"],
    transportGuidance: "Train to Haridwar or Yog Nagari Rishikesh followed by shared Vikram autos along Badrinath Road.",
    precautions: ["Respect vegetarian/alcohol-free zones near ghats", "Only raft with certified operators wearing life jackets", "Watch out for macaques near bridges"],
    packingTags: ["spiritual", "adventure", "walking", "modest-attire"],
    popularityScore: 89
  },
  {
    slug: "udaipur",
    name: "Udaipur",
    state: "Rajasthan",
    region: "North",
    category: "heritage",
    tagline: "Lake Pichola marble ghats, Aravalli monsoon palaces, and quiet lakeside lanes",
    description: "Ringed by the Aravalli hills, Udaipur slows down Rajasthan\u2019s royal grandeur into serene lake ferries, painted havelis, and evening courtyard folk performances.",
    accentTone: "#0369A1",
    bestTimeToVisit: "September to March",
    avoidMonths: "May to June (high daytime heat)",
    climateSeasonNote: "Pleasant breezes around lakes October\u2013March (11\xB0C\u201327\xB0C); picturesque green hills post-August.",
    idealDurationDays: { min: 2, max: 4 },
    costPerDay: {
      budget: { accommodationPerNight: 950, foodPerDay: 550, localTransportPerDay: 450, sightseeingPerDay: 450 },
      standard: { accommodationPerNight: 2700, foodPerDay: 1200, localTransportPerDay: 750, sightseeingPerDay: 850 },
      comfort: { accommodationPerNight: 6500, foodPerDay: 2400, localTransportPerDay: 1400, sightseeingPerDay: 1500 }
    },
    baseTransportFromHubs: [
      { origin: "Delhi", trainCostRoundTrip: 1200, busCostRoundTrip: 1600, flightCostRoundTrip: 6200, durationHoursTrain: 12, durationHoursBus: 11.5, durationHoursFlight: 1.3 },
      { origin: "Mumbai", trainCostRoundTrip: 1350, busCostRoundTrip: 1800, flightCostRoundTrip: 6400, durationHoursTrain: 16, durationHoursBus: 14, durationHoursFlight: 1.4 },
      { origin: "Bengaluru", trainCostRoundTrip: 2500, busCostRoundTrip: 3800, flightCostRoundTrip: 9400, durationHoursTrain: 34, durationHoursBus: 32, durationHoursFlight: 2.5 }
    ],
    attractions: [
      { name: "City Palace Museum & Crystal Gallery", category: "heritage", zone: "Lake Pichola East", estimatedCost: 500, durationHours: 3, bestTime: "Morning", description: "Sprawling lakeside Mewar palace overlooking Jagmandir Island." },
      { name: "Lake Pichola Sunset Boat Ride", category: "relaxation", zone: "Lake Pichola East", estimatedCost: 450, durationHours: 1.5, bestTime: "Sunset", description: "Calm boat loop past Gangaur Ghat, Taj Lake Palace, and Aravalli reflections." },
      { name: "Bagore Ki Haveli Folk Performance", category: "culture", zone: "Old City Ghats", estimatedCost: 150, durationHours: 1.5, bestTime: "Evening", description: "Traditional Mewari puppetry and folk dances in an 18th-century lakeside courtyard." },
      { name: "Sajjangarh Monsoon Palace Ridge", category: "nature", zone: "Aravalli West", estimatedCost: 350, durationHours: 2.5, bestTime: "Sunset", description: "Hilltop observatory above Fateh Sagar Lake with sweeping valley views." },
      { name: "Bahubali Hills & Badi Lake Morning Trek", category: "adventure", zone: "Aravalli West", estimatedCost: 200, durationHours: 2.5, bestTime: "Sunrise", description: "Short ridge climb overlooking turquoise Badi Lake." }
    ],
    culturalInfo: "Mewar heritage shines in Pichwai miniature painting, brass crafts, and lakeside evening gatherings at Ambrai and Gangaur Ghats.",
    localExperiences: ["Morning chai at Gangaur Ghat", "Cycling along Fateh Sagar promenade", "Miniature painting studio visit"],
    transportGuidance: "Old City ghats are best explored on foot or bicycle; autos easily reach Fateh Sagar and Sajjangarh base.",
    precautions: ["Carry cash for small lakeside boats and ghat eateries", "Old City lanes are narrow\u2014prefer walking inside the core", "Wear comfortable grip shoes on polished palace marble"],
    packingTags: ["heritage", "lake-breeze", "walking"],
    popularityScore: 91
  },
  {
    slug: "coorg",
    name: "Coorg",
    state: "Karnataka",
    region: "South",
    category: "mountain",
    tagline: "Shade-grown coffee estates, misty Western Ghats ridges, and Kodava spice trails",
    description: "Kodagu (Coorg) is a lush Western Ghats highland known for estate homestays, cardamom-scented mist, cascading falls, and distinct Kodava heritage.",
    accentTone: "#0F766E",
    bestTimeToVisit: "October to March",
    avoidMonths: "July (heavy Western Ghats rainfall)",
    climateSeasonNote: "Cool misty mornings (12\xB0C\u201324\xB0C) in winter; vibrant coffee blossoms in March\u2013April.",
    idealDurationDays: { min: 2, max: 4 },
    costPerDay: {
      budget: { accommodationPerNight: 1050, foodPerDay: 550, localTransportPerDay: 550, sightseeingPerDay: 300 },
      standard: { accommodationPerNight: 2600, foodPerDay: 1100, localTransportPerDay: 900, sightseeingPerDay: 650 },
      comfort: { accommodationPerNight: 5900, foodPerDay: 2e3, localTransportPerDay: 1700, sightseeingPerDay: 1300 }
    },
    baseTransportFromHubs: [
      { origin: "Bengaluru", trainCostRoundTrip: 750, busCostRoundTrip: 1100, flightCostRoundTrip: 5800, durationHoursTrain: 6.5, durationHoursBus: 6, durationHoursFlight: 3.5 },
      { origin: "Chennai", trainCostRoundTrip: 1200, busCostRoundTrip: 1650, flightCostRoundTrip: 6400, durationHoursTrain: 11, durationHoursBus: 10, durationHoursFlight: 3.5 },
      { origin: "Hyderabad", trainCostRoundTrip: 1750, busCostRoundTrip: 2500, flightCostRoundTrip: 7800, durationHoursTrain: 18, durationHoursBus: 16, durationHoursFlight: 4 }
    ],
    attractions: [
      { name: "Raja\u2019s Seat Sunrise & Madikeri Fort", category: "nature", zone: "Madikeri Core", estimatedCost: 100, durationHours: 2, bestTime: "Sunrise", description: "Terraced hill garden overlooking misty Kodagu valleys." },
      { name: "Estate Coffee & Pepper Walk", category: "food", zone: "Madikeri Core", estimatedCost: 450, durationHours: 2.5, bestTime: "Morning", description: "Guided plantation walk learning arabica roasting and black pepper harvesting." },
      { name: "Abbey Falls Suspension Bridge", category: "nature", zone: "Madikeri Core", estimatedCost: 150, durationHours: 1.5, bestTime: "Morning", description: "Roaring waterfall framed by coffee and spice canopies." },
      { name: "Mandalpatti Ridge Jeep Excursion", category: "adventure", zone: "Pushpagiri Hills", estimatedCost: 900, durationHours: 3.5, bestTime: "Early morning", description: "Shola-grassland hilltop drive with dramatic cloud valleys." },
      { name: "Namdroling Golden Temple (Bylakuppe)", category: "culture", zone: "Kushalnagar East", estimatedCost: 100, durationHours: 2.5, bestTime: "Afternoon", description: "Serene Tibetan settlement and golden monastery halls." }
    ],
    culturalInfo: "Home to the Kodava community, famous for bamboo-shoot curries, wild Coorg honey, and hospitality inside heritage estate bungalows.",
    localExperiences: ["Filter coffee brewed from estate beans", "Akki rotti and pandi/mushroom curry", "Morning birdwatching in coffee shade"],
    transportGuidance: "KSRTC buses run frequently from Bengaluru/Mysuru to Madikeri and Kushalnagar; local cabs are ideal for dispersed estates.",
    precautions: ["Carry leech socks if trekking during damp months", "Book Mandalpatti 4x4 jeeps only via official stands", "Respect private coffee estate boundaries"],
    packingTags: ["mountain", "cool-weather", "walking", "rain-ready"],
    popularityScore: 88
  }
];
async function ensureDestinationsSeeded() {
  const count = await Destination.countDocuments();
  if (count === 0) {
    await Destination.insertMany(SEED_DESTINATIONS);
    return;
  }
  for (const dest of SEED_DESTINATIONS) {
    await Destination.updateOne(
      { slug: dest.slug },
      { $setOnInsert: dest, $set: { imageUrl: dest.imageUrl } },
      { upsert: true }
    );
  }
}

// backend/middleware/validateRequest.ts
function containsUnsafeOperator(value) {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some(containsUnsafeOperator);
  }
  for (const [key, nested] of Object.entries(value)) {
    if (key.startsWith("$") || key.includes(".")) {
      return true;
    }
    if (containsUnsafeOperator(nested)) {
      return true;
    }
  }
  return false;
}
function sanitizeNoSqlInput(req, res, next) {
  if (containsUnsafeOperator(req.body) || containsUnsafeOperator(req.query)) {
    res.status(400).json({
      success: false,
      error: "Invalid request payload keys."
    });
    return;
  }
  next();
}
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: "Validation error",
        details: result.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
      });
      return;
    }
    req.body = result.data;
    next();
  };
}

// backend/routes/aiRoutes.ts
import { Router } from "express";

// backend/controllers/aiController.ts
import { z as z2 } from "zod";

// backend/ai/prompts/budgetPrompt.ts
var BUDGET_OPTIMIZATION_SYSTEM_PROMPT = `You are the Budget Optimization Agent for TripWise.
All financial numbers come strictly from TripWise's deterministic backend budget calculator.
Never alter, round arbitrarily, or invent cost totals.
Explain which category drives the highest expense and recommend the concrete backend-calculated alternatives that bring the trip within budget.`;
function buildBudgetOptimizationPrompt(params) {
  return `User budget query: "${params.userQuery}"
Deterministic backend calculation:
${JSON.stringify(params.calculationResult, null, 2)}

Explain in 2-3 clear sentences:
1. Whether the current estimate fits the budget or exceeds it (cite exact \u20B9 amounts from the JSON).
2. Which expense category is the largest driver.
3. The most effective cost-saving alternatives from the 'alternatives' array and the exact recalculated total.`;
}

// backend/ai/providers/aiProvider.ts
import { GoogleGenAI } from "@google/genai";
import axios from "axios";
var AIProviderError = class extends Error {
  constructor(message, code, provider) {
    super(message);
    this.code = code;
    this.provider = provider;
    this.name = "AIProviderError";
  }
};
var GeminiProvider = class {
  constructor() {
    this.providerName = "gemini";
    this.modelName = "gemini-4-hydrogen";
    this.client = null;
  }
  getClient() {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new AIProviderError("GEMINI_API_KEY is not configured", "UNCONFIGURED", this.providerName);
    }
    if (!this.client) {
      this.client = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } }
      });
    }
    return this.client;
  }
  isConfigured() {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    return Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY");
  }
  async generateText(options) {
    const ai = this.getClient();
    const toolCallsExecuted = [];
    const sdkTools = options.tools?.map((t) => ({
      type: "function",
      name: t.name,
      description: t.description,
      parameters: t.parameters
    }));
    const basePayload = {
      model: this.modelName,
      input: options.prompt,
      system_instruction: options.systemInstruction,
      store: false
    };
    if (sdkTools && sdkTools.length > 0) {
      basePayload.tools = sdkTools;
    }
    let interaction = await ai.interactions.create(basePayload);
    let rounds = 0;
    const accumulatedSteps = [
      { type: "user_input", content: [{ type: "text", text: options.prompt }] }
    ];
    while (rounds < 2 && options.tools && options.tools.length > 0) {
      const steps = interaction.steps ?? [];
      const calls = steps.filter((s) => s.type === "function_call");
      if (calls.length === 0) break;
      accumulatedSteps.push(...steps);
      const resultSteps = await Promise.all(
        calls.map(async (call) => {
          const tool = options.tools?.find((t) => t.name === call.name);
          if (!tool) {
            return {
              type: "function_result",
              call_id: call.id ?? "",
              name: call.name ?? "unknown",
              result: JSON.stringify({ error: `Tool ${call.name} not found` })
            };
          }
          toolCallsExecuted.push(tool.name);
          const output = await tool.execute(call.arguments ?? {});
          return {
            type: "function_result",
            call_id: call.id ?? "",
            name: call.name ?? tool.name,
            result: JSON.stringify(output)
          };
        })
      );
      accumulatedSteps.push(...resultSteps);
      interaction = await ai.interactions.create({
        model: this.modelName,
        input: accumulatedSteps,
        system_instruction: options.systemInstruction,
        tools: sdkTools,
        store: false
      });
      rounds += 1;
    }
    const text = interaction.output_text?.trim();
    if (!text) {
      throw new AIProviderError("Empty response from Gemini Interactions API", "INVALID_OUTPUT", this.providerName);
    }
    return {
      text,
      structured: text,
      provider: this.providerName,
      model: this.modelName,
      toolCallsExecuted
    };
  }
  async generateStructured(options) {
    const ai = this.getClient();
    const interaction = await ai.interactions.create({
      model: this.modelName,
      input: options.prompt,
      system_instruction: options.systemInstruction,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: options.schema
      }
    });
    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new AIProviderError("Empty JSON response from Gemini", "INVALID_OUTPUT", this.providerName);
    }
    try {
      const parsed = JSON.parse(raw);
      return {
        text: raw,
        structured: parsed,
        provider: this.providerName,
        model: this.modelName,
        toolCallsExecuted: []
      };
    } catch {
      throw new AIProviderError("Malformed JSON returned by Gemini", "INVALID_OUTPUT", this.providerName);
    }
  }
};
var OpenAICompatibleProvider = class {
  isConfigured() {
    const key = this.getApiKey()?.trim();
    return Boolean(key && key.length > 8);
  }
  async generateText(options) {
    const apiKey = this.getApiKey()?.trim();
    if (!apiKey) {
      throw new AIProviderError(`${this.providerName.toUpperCase()} API key is not configured`, "UNCONFIGURED", this.providerName);
    }
    const response = await axios.post(
      this.endpoint,
      {
        model: this.modelName,
        messages: [
          { role: "system", content: options.systemInstruction },
          { role: "user", content: options.prompt }
        ],
        temperature: 0.3
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        timeout: options.timeoutMs ?? 15e3
      }
    );
    const text = response.data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new AIProviderError(`Empty output from ${this.providerName}`, "INVALID_OUTPUT", this.providerName);
    }
    return {
      text,
      structured: text,
      provider: this.providerName,
      model: this.modelName,
      toolCallsExecuted: []
    };
  }
  async generateStructured(options) {
    const apiKey = this.getApiKey()?.trim();
    if (!apiKey) {
      throw new AIProviderError(`${this.providerName.toUpperCase()} API key is not configured`, "UNCONFIGURED", this.providerName);
    }
    const schemaInstruction = `${options.systemInstruction}
Respond ONLY with valid JSON matching this schema:
${JSON.stringify(options.schema)}`;
    const response = await axios.post(
      this.endpoint,
      {
        model: this.modelName,
        messages: [
          { role: "system", content: schemaInstruction },
          { role: "user", content: options.prompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        timeout: options.timeoutMs ?? 15e3
      }
    );
    const raw = response.data?.choices?.[0]?.message?.content?.trim();
    if (!raw) {
      throw new AIProviderError(`Empty JSON output from ${this.providerName}`, "INVALID_OUTPUT", this.providerName);
    }
    try {
      const parsed = JSON.parse(raw);
      return {
        text: raw,
        structured: parsed,
        provider: this.providerName,
        model: this.modelName,
        toolCallsExecuted: []
      };
    } catch {
      throw new AIProviderError(`Malformed JSON from ${this.providerName}`, "INVALID_OUTPUT", this.providerName);
    }
  }
};
var OpenAIProvider = class extends OpenAICompatibleProvider {
  constructor() {
    super(...arguments);
    this.providerName = "openai";
    this.modelName = "gpt-4o-mini";
    this.endpoint = "https://api.openai.com/v1/chat/completions";
  }
  getApiKey() {
    return process.env.OPENAI_API_KEY;
  }
};
var GroqProvider = class extends OpenAICompatibleProvider {
  constructor() {
    super(...arguments);
    this.providerName = "groq";
    this.modelName = "llama-3.3-70b-versatile";
    this.endpoint = "https://api.groq.com/openai/v1/chat/completions";
  }
  getApiKey() {
    return process.env.GROQ_API_KEY;
  }
};

// backend/ai/providers/providerFactory.ts
var providers = {
  gemini: new GeminiProvider(),
  openai: new OpenAIProvider(),
  groq: new GroqProvider()
};
var cooldownMap = /* @__PURE__ */ new Map();
function getActiveProvider() {
  const configured = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (configured === "openai") return providers.openai;
  if (configured === "groq") return providers.groq;
  return providers.gemini;
}
function getProviderStatus() {
  const active = getActiveProvider();
  const cooldown = cooldownMap.get(active.providerName);
  const inCooldown = Boolean(cooldown && cooldown.until > Date.now());
  return {
    activeProvider: active.providerName,
    model: active.modelName,
    configured: active.isConfigured(),
    inFallbackCooldown: inCooldown,
    availableProviders: Object.values(providers).map((p) => ({
      name: p.providerName,
      model: p.modelName,
      configured: p.isConfigured()
    }))
  };
}
async function withTimeout(promise, timeoutMs, providerName) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new AIProviderError(`AI request exceeded ${timeoutMs}ms timeout`, "TIMEOUT", providerName));
        }, timeoutMs);
      })
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
function isNonRetryableUpstreamError(err) {
  const msg = err instanceof Error ? err.message : String(err);
  const status = err?.status;
  if (status === 429 || /429|rate limit|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
    return { nonRetryable: true, reason: "Upstream AI quota/rate limit reached (429)" };
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return { nonRetryable: true, reason: "AI API key rejected or unauthorized" };
  }
  return { nonRetryable: false, reason: msg };
}
async function executeWithRetry(operation, options) {
  const provider = getActiveProvider();
  if (!provider.isConfigured()) {
    throw new AIProviderError(`${provider.providerName} credentials are unavailable`, "UNCONFIGURED", provider.providerName);
  }
  const activeCooldown = cooldownMap.get(provider.providerName);
  if (activeCooldown && activeCooldown.until > Date.now()) {
    throw new AIProviderError(activeCooldown.reason, "UPSTREAM_ERROR", provider.providerName);
  }
  const timeoutMs = options?.timeoutMs ?? 9e3;
  const maxRetries = options?.maxRetries ?? 1;
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await withTimeout(operation(provider), timeoutMs, provider.providerName);
    } catch (err) {
      lastError = err;
      const check = isNonRetryableUpstreamError(err);
      if (check.nonRetryable) {
        cooldownMap.set(provider.providerName, {
          until: Date.now() + 6e4,
          reason: check.reason
        });
        throw new AIProviderError(check.reason, "UPSTREAM_ERROR", provider.providerName);
      }
      if (err instanceof AIProviderError && err.code === "UNCONFIGURED") {
        throw err;
      }
      if (err instanceof AIProviderError && err.code === "TIMEOUT") {
        cooldownMap.set(provider.providerName, {
          until: Date.now() + 3e4,
          reason: err.message
        });
        throw err;
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
      }
    }
  }
  if (lastError instanceof AIProviderError) {
    throw lastError;
  }
  const message = lastError instanceof Error ? lastError.message : "Unknown AI provider failure";
  throw new AIProviderError(message, "UPSTREAM_ERROR", provider.providerName);
}
async function generateStructuredWithProvider(options) {
  return executeWithRetry((provider) => provider.generateStructured(options), {
    timeoutMs: options.timeoutMs ?? 9e3,
    maxRetries: 1
  });
}
async function generateTextWithProvider(options) {
  return executeWithRetry((provider) => provider.generateText(options), {
    timeoutMs: options.timeoutMs ?? 9e3,
    maxRetries: 1
  });
}

// backend/ai/tools/budgetCalculatorTool.ts
function calculateDeterministicBudget(input) {
  const durationDays = Math.max(1, Math.min(21, Math.round(input.durationDays || 3)));
  const travelers = Math.max(1, Math.min(20, Math.round(input.travelers || 1)));
  const style = input.travelStyle || "balanced";
  const mode = input.transportMode || "train";
  const originCity = (input.originCity || "Bengaluru").trim();
  const tierKey = style === "balanced" ? "standard" : style;
  const tier = input.destination.costPerDay[tierKey];
  const nights = Math.max(1, durationDays - 1);
  const roomsNeeded = Math.ceil(travelers / 2);
  const hubMatch = input.destination.baseTransportFromHubs.find(
    (h) => h.origin.toLowerCase() === originCity.toLowerCase()
  ) || input.destination.baseTransportFromHubs[0];
  const perPersonIntercity = hubMatch ? mode === "flight" ? hubMatch.flightCostRoundTrip : mode === "bus" ? hubMatch.busCostRoundTrip : hubMatch.trainCostRoundTrip : mode === "flight" ? 7200 : mode === "bus" ? 2200 : 1500;
  const intercityTransport = perPersonIntercity * travelers;
  const localTransport = tier.localTransportPerDay * durationDays * Math.ceil(travelers / 2);
  const transport = Math.round(intercityTransport + localTransport);
  const accommodation = Math.round(tier.accommodationPerNight * nights * roomsNeeded);
  const food = Math.round(tier.foodPerDay * durationDays * travelers);
  const sightseeing = Math.round(tier.sightseeingPerDay * durationDays * travelers);
  const subtotal = transport + accommodation + food + sightseeing;
  const miscellaneous = Math.round(subtotal * 0.06);
  const total = subtotal + miscellaneous;
  const budgetLimit = input.budgetLimit && input.budgetLimit > 0 ? input.budgetLimit : total;
  const overBudgetBy = Math.max(0, total - budgetLimit);
  const drivers = [
    { name: "Transport", value: transport },
    { name: "Accommodation", value: accommodation },
    { name: "Food & Dining", value: food },
    { name: "Sightseeing & Activities", value: sightseeing }
  ].sort((a, b) => b.value - a.value);
  const alternatives = [];
  if (mode === "flight" && hubMatch) {
    const trainTotalTransport = hubMatch.trainCostRoundTrip * travelers + localTransport;
    const savings = Math.max(0, transport - trainTotalTransport);
    if (savings > 0) {
      const nextTotal = total - savings;
      alternatives.push({
        id: "switch-to-train",
        title: `Switch from flight to overnight train from ${hubMatch.origin}`,
        category: "transport",
        estimatedSavings: savings,
        recalculatedTotal: nextTotal,
        fitsBudgetAfterChange: nextTotal <= budgetLimit,
        tradeoffNote: `Saves \u20B9${savings.toLocaleString("en-IN")}; increases transit to ~${hubMatch.durationHoursTrain}h each way.`
      });
    }
  }
  if (style !== "budget") {
    const lowerTier = style === "comfort" ? input.destination.costPerDay.standard : input.destination.costPerDay.budget;
    const lowerAccom = lowerTier.accommodationPerNight * nights * roomsNeeded;
    const savings = Math.max(0, accommodation - lowerAccom);
    if (savings > 0) {
      const nextTotal = total - savings;
      alternatives.push({
        id: "downgrade-stay-tier",
        title: style === "comfort" ? "Move from luxury resort to boutique standard stay" : "Switch to verified budget homestay / hostel",
        category: "accommodation",
        estimatedSavings: savings,
        recalculatedTotal: nextTotal,
        fitsBudgetAfterChange: nextTotal <= budgetLimit,
        tradeoffNote: `Cuts stay spend to \u20B9${lowerTier.accommodationPerNight.toLocaleString("en-IN")}/night per room.`
      });
    }
  }
  const foodSavings = Math.round(food * 0.25);
  const sightSavings = Math.round(sightseeing * 0.3);
  const diningSightSavings = foodSavings + sightSavings;
  if (diningSightSavings > 0) {
    const nextTotal = total - diningSightSavings;
    alternatives.push({
      id: "local-eats-and-free-sights",
      title: "Eat at local dhabas/caf\xE9s and prioritize free scenic viewpoints",
      category: "food",
      estimatedSavings: diningSightSavings,
      recalculatedTotal: nextTotal,
      fitsBudgetAfterChange: nextTotal <= budgetLimit,
      tradeoffNote: "Preserves full trip length while trimming dining & paid tour markups."
    });
  }
  if (durationDays >= 3) {
    const oneNight = tier.accommodationPerNight * roomsNeeded;
    const oneDayVar = (tier.foodPerDay + tier.sightseeingPerDay) * travelers + tier.localTransportPerDay * Math.ceil(travelers / 2);
    const daySavings = Math.round(oneNight + oneDayVar);
    const nextTotal = Math.max(intercityTransport, total - daySavings);
    alternatives.push({
      id: "trim-one-day",
      title: `Shorten itinerary from ${durationDays} days to ${durationDays - 1} days`,
      category: "duration",
      estimatedSavings: daySavings,
      recalculatedTotal: nextTotal,
      fitsBudgetAfterChange: nextTotal <= budgetLimit,
      tradeoffNote: "Focuses on top-priority attractions with 1 fewer hotel night."
    });
  }
  return {
    destinationName: input.destination.name,
    destinationSlug: input.destination.slug,
    originCity: hubMatch ? hubMatch.origin : originCity,
    durationDays,
    travelers,
    travelStyle: style,
    transportMode: mode,
    budgetLimit,
    expenses: {
      transport,
      accommodation,
      food,
      sightseeing,
      miscellaneous,
      total
    },
    perPersonTotal: Math.round(total / travelers),
    dailyAverage: Math.round(total / durationDays),
    withinBudget: total <= budgetLimit,
    overBudgetBy,
    highestCostDriver: drivers[0]?.name || "Accommodation",
    alternatives
  };
}

// backend/ai/tools/destinationSearchTool.ts
async function searchAndScoreDestinations(params) {
  const filter = {};
  if (params.category && params.category !== "all") {
    filter.category = params.category.toLowerCase();
  }
  if (params.region && params.region !== "all") {
    filter.region = new RegExp(`^${escapeRegex(params.region)}$`, "i");
  }
  const allDestinations = await Destination.find(filter).lean();
  const durationDays = Math.max(1, Math.min(21, params.durationDays || 3));
  const travelers = Math.max(1, Math.min(20, params.travelers || 2));
  const originCity = params.originCity || "Bengaluru";
  const budgetLimit = params.budgetLimit && params.budgetLimit > 0 ? params.budgetLimit : 2e4;
  const prefs = (params.preferences || []).map((p) => p.toLowerCase());
  const q = (params.query || "").toLowerCase();
  const scored = allDestinations.map((dest) => {
    const budgetCalc = calculateDeterministicBudget({
      destination: dest,
      durationDays,
      travelers,
      originCity,
      travelStyle: "budget",
      transportMode: "train",
      budgetLimit
    });
    const standardCalc = calculateDeterministicBudget({
      destination: dest,
      durationDays,
      travelers,
      originCity,
      travelStyle: "balanced",
      transportMode: "train",
      budgetLimit
    });
    const bestFitEstimate = standardCalc.expenses.total <= budgetLimit ? standardCalc.expenses.total : budgetCalc.expenses.total;
    const withinBudget = bestFitEstimate <= budgetLimit;
    let budgetFit = 0;
    if (bestFitEstimate <= budgetLimit) {
      const headroomRatio = (budgetLimit - bestFitEstimate) / Math.max(budgetLimit, 1);
      budgetFit = Math.round(32 + Math.min(8, headroomRatio * 15));
    } else {
      const overrunRatio = (bestFitEstimate - budgetLimit) / Math.max(budgetLimit, 1);
      budgetFit = Math.max(4, Math.round(28 - overrunRatio * 40));
    }
    let preferenceMatch = 12;
    const searchable = `${dest.name} ${dest.state} ${dest.category} ${dest.tagline} ${dest.description} ${dest.packingTags.join(" ")}`.toLowerCase();
    const keywords = [...prefs, ...q.split(/\s+/).filter((w) => w.length > 2)];
    let hits = 0;
    for (const kw of keywords) {
      if (searchable.includes(kw)) hits += 1;
      if (dest.category === kw) hits += 2;
      if (kw === "mountains" && dest.category === "mountain") hits += 2;
      if ((kw === "beach" || kw === "beaches") && dest.category === "coastal") hits += 2;
    }
    preferenceMatch = Math.min(25, 10 + hits * 4);
    let durationFit = 14;
    if (durationDays >= dest.idealDurationDays.min && durationDays <= dest.idealDurationDays.max) {
      durationFit = 20;
    } else if (Math.abs(durationDays - dest.idealDurationDays.min) <= 1 || Math.abs(durationDays - dest.idealDurationDays.max) <= 1) {
      durationFit = 15;
    } else {
      durationFit = 9;
    }
    const popularity = Math.round(dest.popularityScore / 100 * 15);
    const totalScore = Math.min(100, budgetFit + preferenceMatch + durationFit + popularity);
    const tierLabel = standardCalc.expenses.total <= budgetLimit ? "balanced stay" : "budget-friendly stay & train";
    const suitabilitySummary = withinBudget ? `Fits your \u20B9${budgetLimit.toLocaleString("en-IN")} budget using ${tierLabel} (est. \u20B9${bestFitEstimate.toLocaleString("en-IN")} total for ${travelers} traveler${travelers > 1 ? "s" : ""}).` : `Slightly above \u20B9${budgetLimit.toLocaleString("en-IN")} at est. \u20B9${bestFitEstimate.toLocaleString("en-IN")}; trim 1 day or switch travel tier to optimize.`;
    return {
      slug: dest.slug,
      name: dest.name,
      state: dest.state,
      region: dest.region,
      category: dest.category,
      tagline: dest.tagline,
      imageUrl: dest.imageUrl,
      bestTimeToVisit: dest.bestTimeToVisit,
      idealDurationDays: dest.idealDurationDays,
      estimatedCost: bestFitEstimate,
      perPersonCost: Math.round(bestFitEstimate / travelers),
      withinBudget,
      recommendationScore: totalScore,
      scoreBreakdown: {
        budgetFit,
        preferenceMatch,
        durationFit,
        popularity
      },
      suitabilitySummary
    };
  });
  scored.sort((a, b) => b.recommendationScore - a.recommendationScore);
  return scored.slice(0, params.limit ?? 5);
}
async function findDestinationByNameOrSlug(nameOrSlug) {
  if (!nameOrSlug) return null;
  const cleaned = nameOrSlug.trim();
  if (!cleaned) return null;
  const doc = await Destination.findOne({
    $or: [
      { slug: cleaned.toLowerCase() },
      { name: new RegExp(`^${escapeRegex(cleaned)}$`, "i") },
      { name: new RegExp(escapeRegex(cleaned), "i") }
    ]
  }).lean();
  return doc ?? null;
}
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// backend/ai/agents/budgetOptimizationAgent.ts
var BUDGET_AGENT_NAME = "Budget Optimization Agent";
async function runBudgetOptimizationAgent(params) {
  const startedAt = Date.now();
  const destination = await findDestinationByNameOrSlug(params.destinationNameOrSlug) || await findDestinationByNameOrSlug("goa");
  if (!destination) {
    throw new Error("No destination records available for budget calculation.");
  }
  const calculation = calculateDeterministicBudget({
    destination,
    durationDays: params.durationDays || 3,
    travelers: params.travelers || 2,
    originCity: params.originCity || "Bengaluru",
    travelStyle: params.travelStyle || "balanced",
    transportMode: params.transportMode || "train",
    budgetLimit: params.budgetLimit
  });
  const topAlt = calculation.alternatives[0];
  const deterministicExplanation = calculation.withinBudget ? `Estimated ${calculation.durationDays}-day ${calculation.destinationName} trip cost is \u20B9${calculation.expenses.total.toLocaleString("en-IN")} (\u20B9${calculation.perPersonTotal.toLocaleString("en-IN")}/person), which fits within your \u20B9${calculation.budgetLimit.toLocaleString("en-IN")} budget. The largest expense driver is ${calculation.highestCostDriver}.` : `Estimated ${calculation.durationDays}-day ${calculation.destinationName} trip cost is \u20B9${calculation.expenses.total.toLocaleString("en-IN")}, exceeding your \u20B9${calculation.budgetLimit.toLocaleString("en-IN")} budget by \u20B9${calculation.overBudgetBy.toLocaleString("en-IN")}. ${topAlt ? `Applying "${topAlt.title}" saves \u20B9${topAlt.estimatedSavings.toLocaleString("en-IN")} for a recalculated total of \u20B9${topAlt.recalculatedTotal.toLocaleString("en-IN")}.` : ""}`;
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: BUDGET_OPTIMIZATION_SYSTEM_PROMPT,
      prompt: buildBudgetOptimizationPrompt({
        userQuery: params.userQuery,
        calculationResult: calculation
      }),
      timeoutMs: 14e3
    });
    return {
      agentName: BUDGET_AGENT_NAME,
      data: { calculation, explanation: aiRes.text },
      summary: `Calculated \u20B9${calculation.expenses.total} total (${calculation.withinBudget ? "within budget" : `over by \u20B9${calculation.overBudgetBy}`}).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt
    };
  } catch (err) {
    return {
      agentName: BUDGET_AGENT_NAME,
      data: { calculation, explanation: deterministicExplanation },
      summary: `Deterministic calculator computed \u20B9${calculation.expenses.total} total.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "AI provider unavailable",
      executionDuration: Date.now() - startedAt
    };
  }
}

// backend/ai/prompts/destinationPrompt.ts
var DESTINATION_RECOMMENDATION_SYSTEM_PROMPT = `You are the Destination Recommendation Agent for TripWise.
You ONLY recommend destinations retrieved from the TripWise MongoDB catalog.
Never invent destinations, never fabricate prices, and never claim a destination fits a budget unless the backend deterministic calculator confirms withinBudget=true.
Explain clearly why the top ranked destinations fit the user's budget, duration, and preferences.`;
function buildDestinationRecommendationPrompt(params) {
  return `Traveler request: "${params.userQuery}"
Parameters: Budget \u20B9${params.budgetLimit}, Duration ${params.durationDays} days, Travelers ${params.travelers}.
Grounded MongoDB candidates with deterministic weighted scores:
${JSON.stringify(params.scoredCandidates, null, 2)}

Provide a concise, factual explanation (2-3 sentences) highlighting the top matching destinations, why their recommendation scores are highest, and whether they stay within the \u20B9${params.budgetLimit} budget.`;
}

// backend/ai/agents/destinationRecommendationAgent.ts
var DESTINATION_AGENT_NAME = "Destination Recommendation Agent";
async function runDestinationRecommendationAgent(params) {
  const startedAt = Date.now();
  const budgetLimit = params.budgetLimit && params.budgetLimit > 0 ? params.budgetLimit : 15e3;
  const durationDays = params.durationDays || 3;
  const travelers = params.travelers || 2;
  const recommendations = await searchAndScoreDestinations({
    query: params.userQuery,
    category: params.category,
    budgetLimit,
    durationDays,
    travelers,
    originCity: params.originCity,
    preferences: params.preferences,
    limit: params.limit ?? 4
  });
  const top = recommendations[0];
  const deterministicExplanation = top ? `Top match from TripWise's catalog is ${top.name} (${top.state}) with a ${top.recommendationScore}/100 suitability score and an estimated cost of \u20B9${top.estimatedCost.toLocaleString("en-IN")} for ${travelers} traveler${travelers > 1 ? "s" : ""} (${durationDays} days).` : "No matching destinations were found for the specified criteria.";
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: DESTINATION_RECOMMENDATION_SYSTEM_PROMPT,
      prompt: buildDestinationRecommendationPrompt({
        userQuery: params.userQuery,
        budgetLimit,
        durationDays,
        travelers,
        scoredCandidates: recommendations
      }),
      timeoutMs: 14e3
    });
    return {
      agentName: DESTINATION_AGENT_NAME,
      data: { recommendations, explanation: aiRes.text },
      summary: `Ranked ${recommendations.length} MongoDB destinations (top: ${top?.name ?? "none"}).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt
    };
  } catch (err) {
    return {
      agentName: DESTINATION_AGENT_NAME,
      data: { recommendations, explanation: deterministicExplanation },
      summary: `Ranked ${recommendations.length} MongoDB destinations via weighted scoring fallback.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "AI provider unavailable",
      executionDuration: Date.now() - startedAt
    };
  }
}

// backend/ai/prompts/itineraryPrompt.ts
var ITINERARY_PLANNING_SYSTEM_PROMPT = `You are the Itinerary Planning Agent for TripWise.
Build or modify practical day-wise schedules strictly from the destination's curated MongoDB attractions.
Group attractions logically by zone, include meals and rest periods, state estimated activity costs in INR, and remind the user to confirm before saving modifications to an existing trip.`;
function buildItinerarySummaryPrompt(params) {
  return `${params.isModification ? `Modified Day ${params.targetDay} (focus: ${params.requestedFocus})` : `Generated ${params.durationDays}-day itinerary`} for ${params.destinationName}:
${JSON.stringify(params.days, null, 2)}

Write a crisp 2-3 sentence overview describing how the days are organized geographically, mentioning key highlights, meal/rest pacing, and noting that the user can review and confirm before saving.`;
}

// backend/ai/tools/itineraryTool.ts
function buildDeterministicItinerary(input) {
  const daysCount = Math.max(1, Math.min(14, input.durationDays || 3));
  const travelers = Math.max(1, input.travelers || 2);
  const prefs = (input.preferences || []).map((p) => p.toLowerCase());
  const byZone = /* @__PURE__ */ new Map();
  const sortedAttractions = [...input.destination.attractions].sort((a, b) => {
    const aScore = prefs.includes(a.category) ? 1 : 0;
    const bScore = prefs.includes(b.category) ? 1 : 0;
    return bScore - aScore;
  });
  for (const attr of sortedAttractions) {
    const list = byZone.get(attr.zone) ?? [];
    list.push(attr);
    byZone.set(attr.zone, list);
  }
  const zones = Array.from(byZone.entries());
  const days = [];
  const usedNames = /* @__PURE__ */ new Set();
  for (let d = 1; d <= daysCount; d += 1) {
    const activities = [];
    if (d === 1) {
      activities.push({
        timeSlot: "09:30 AM",
        title: `Arrival in ${input.destination.name} & Check-in`,
        zone: "Town Center",
        category: "logistics",
        estimatedCost: 0,
        notes: "Freshen up, confirm local transit, and enjoy a light welcome meal."
      });
    }
    const zoneEntry = zones[(d - 1) % Math.max(zones.length, 1)];
    const zoneName = zoneEntry?.[0] || "Central Zone";
    const candidates = (zoneEntry?.[1] || []).filter((a) => !usedNames.has(a.name));
    const fallbackCandidates = sortedAttractions.filter((a) => !usedNames.has(a.name));
    const slots = d === 1 ? ["02:30 PM", "05:30 PM"] : d === daysCount ? ["09:30 AM", "01:30 PM"] : ["09:00 AM", "02:00 PM", "05:15 PM"];
    const pool = [...candidates, ...fallbackCandidates];
    for (const slot of slots) {
      const pick = pool.find((item) => !usedNames.has(item.name));
      if (!pick) break;
      usedNames.add(pick.name);
      activities.push({
        timeSlot: slot,
        title: pick.name,
        zone: pick.zone,
        category: pick.category,
        estimatedCost: pick.estimatedCost * travelers,
        notes: pick.description
      });
    }
    if (d === daysCount) {
      activities.push({
        timeSlot: "04:30 PM",
        title: `Local Market Walk & Departure from ${input.destination.name}`,
        zone: "Town Center",
        category: "shopping",
        estimatedCost: 0,
        notes: "Pick up regional crafts/spices before heading to station or airport."
      });
    }
    const estimatedDayCost = activities.reduce((sum, a) => sum + a.estimatedCost, 0);
    const theme = d === 1 ? `Arrival & ${zoneName} Orientation` : d === daysCount ? `Morning Highlights & Departure` : `${zoneName} Deep Exploration`;
    days.push({
      day: d,
      theme,
      activities,
      meals: `Regional breakfast at stay \xB7 Lunch near ${zoneName} \xB7 Local dinner specialty`,
      restNote: d === 1 ? "Keep afternoon light to recover from transit." : "Midday cafe/hotel break between 12:30 PM and 2:00 PM.",
      estimatedDayCost
    });
  }
  const totalSightseeingCost = days.reduce((sum, day) => sum + day.estimatedDayCost, 0);
  return { days, totalSightseeingCost };
}
function modifyItineraryDayFromDestination(params) {
  const travelers = Math.max(1, params.travelers || 2);
  const focusLower = params.requestedFocus.toLowerCase();
  const desiredCategories = [];
  if (focusLower.includes("adventure") || focusLower.includes("trek") || focusLower.includes("raft") || focusLower.includes("kayak")) {
    desiredCategories.push("adventure", "nature");
  } else if (focusLower.includes("food") || focusLower.includes("culinary") || focusLower.includes("spice")) {
    desiredCategories.push("food", "culture");
  } else if (focusLower.includes("relax") || focusLower.includes("chill") || focusLower.includes("beach")) {
    desiredCategories.push("relaxation", "nature");
  } else if (focusLower.includes("culture") || focusLower.includes("heritage") || focusLower.includes("temple")) {
    desiredCategories.push("heritage", "culture");
  } else {
    desiredCategories.push("adventure", "nature", "culture");
  }
  const matchingAttractions = params.destination.attractions.filter(
    (a) => desiredCategories.includes(a.category)
  );
  const pool = matchingAttractions.length >= 2 ? matchingAttractions : params.destination.attractions;
  const targetIndex = Math.max(
    0,
    Math.min(params.existingItinerary.length - 1, params.targetDay - 1)
  );
  const previousDay = params.existingItinerary[targetIndex];
  const slots = ["08:30 AM", "01:30 PM", "05:00 PM"];
  const newActivities = pool.slice(0, 3).map((attr, idx) => ({
    timeSlot: slots[idx] || "03:00 PM",
    title: attr.name,
    zone: attr.zone,
    category: attr.category,
    estimatedCost: attr.estimatedCost * travelers,
    notes: attr.description
  }));
  const newDayCost = newActivities.reduce((sum, a) => sum + a.estimatedCost, 0);
  const oldDayCost = previousDay?.estimatedDayCost || 0;
  const replacedDay = {
    day: params.targetDay,
    theme: `Day ${params.targetDay}: ${capitalize(desiredCategories[0] || "Custom")} Focus`,
    activities: newActivities,
    meals: previousDay?.meals || "Local breakfast, trail lunch, and regional dinner",
    restNote: "Hydrate well and pace energy between morning and afternoon blocks.",
    estimatedDayCost: newDayCost
  };
  const updatedItinerary = params.existingItinerary.map(
    (day, idx) => idx === targetIndex ? replacedDay : day
  );
  return {
    updatedItinerary,
    replacedDay,
    costDelta: newDayCost - oldDayCost
  };
}
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// backend/ai/agents/itineraryPlanningAgent.ts
var ITINERARY_AGENT_NAME = "Itinerary Planning Agent";
async function runItineraryPlanningAgent(params) {
  const startedAt = Date.now();
  const destination = await findDestinationByNameOrSlug(params.destinationNameOrSlug) || await findDestinationByNameOrSlug("ooty");
  if (!destination) {
    throw new Error("Destination not found for itinerary planning.");
  }
  const travelers = params.travelers || 2;
  const isModification = Boolean(
    params.modificationRequest && params.existingItinerary && params.existingItinerary.length > 0
  );
  let itinerary = [];
  let totalSightseeingCost = 0;
  let costDelta = 0;
  let durationDays = params.durationDays || 3;
  if (isModification && params.existingItinerary) {
    const targetDay = Math.max(1, Math.min(params.existingItinerary.length, params.targetDay || 2));
    const mod = modifyItineraryDayFromDestination({
      destination,
      existingItinerary: params.existingItinerary,
      targetDay,
      requestedFocus: params.modificationRequest || "adventure",
      travelers
    });
    itinerary = mod.updatedItinerary;
    costDelta = mod.costDelta;
    durationDays = itinerary.length;
    totalSightseeingCost = itinerary.reduce((sum, d) => sum + d.estimatedDayCost, 0);
  } else {
    const built = buildDeterministicItinerary({
      destination,
      durationDays,
      travelers,
      preferences: params.preferences,
      budgetTier: params.budgetTier
    });
    itinerary = built.days;
    totalSightseeingCost = built.totalSightseeingCost;
  }
  const deterministicExplanation = isModification ? `Prepared an updated Day ${params.targetDay || 2} schedule for ${destination.name} tailored to "${params.modificationRequest}" (activity cost change: ${costDelta >= 0 ? "+" : ""}\u20B9${costDelta.toLocaleString("en-IN")}). Please confirm before saving changes.` : `Built a ${durationDays}-day zone-grouped itinerary for ${destination.name} featuring ${itinerary.reduce((s, d) => s + d.activities.length, 0)} curated stops, meal breaks, and rest windows (est. activity spend \u20B9${totalSightseeingCost.toLocaleString("en-IN")}).`;
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: ITINERARY_PLANNING_SYSTEM_PROMPT,
      prompt: buildItinerarySummaryPrompt({
        destinationName: destination.name,
        durationDays,
        isModification,
        targetDay: params.targetDay,
        requestedFocus: params.modificationRequest,
        days: itinerary
      }),
      timeoutMs: 14e3
    });
    return {
      agentName: ITINERARY_AGENT_NAME,
      data: {
        destinationName: destination.name,
        destinationSlug: destination.slug,
        durationDays,
        itinerary,
        totalSightseeingCost,
        isModification,
        targetDay: params.targetDay,
        costDelta,
        explanation: aiRes.text
      },
      summary: `${isModification ? `Modified Day ${params.targetDay || 2}` : `Generated ${durationDays}-day itinerary`} for ${destination.name}.`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt
    };
  } catch (err) {
    return {
      agentName: ITINERARY_AGENT_NAME,
      data: {
        destinationName: destination.name,
        destinationSlug: destination.slug,
        durationDays,
        itinerary,
        totalSightseeingCost,
        isModification,
        targetDay: params.targetDay,
        costDelta,
        explanation: deterministicExplanation
      },
      summary: `Generated curated ${durationDays}-day schedule from MongoDB attractions.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "AI provider unavailable",
      executionDuration: Date.now() - startedAt
    };
  }
}

// backend/ai/prompts/researchPrompt.ts
var TRAVEL_RESEARCH_SYSTEM_PROMPT = `You are the Travel Research Agent for TripWise.
Use the MongoDB destination record as your primary source of truth, plus verified weather data when explicitly provided.
Never fabricate live weather, train/flight timings, or ticket availability.
Always label seasonal weather notes as stored TripWise reference estimates unless sourceType is LIVE_OPENWEATHER_API.`;
function buildResearchPrompt(params) {
  return `User question: "${params.userQuery}"
MongoDB destination knowledge:
${JSON.stringify(params.destinationRecord, null, 2)}

Weather/seasonal source:
${JSON.stringify(params.weatherInfo, null, 2)}

Answer the user's research question clearly in 3-4 sentences covering highlights, best time to visit, local culture/experiences, transport guidance, and practical precautions. Explicitly state whether weather is a stored seasonal estimate or verified live API reading.`;
}

// backend/ai/tools/weatherResearchTool.ts
import axios2 from "axios";
async function getDestinationWeatherOrSeasonal(destination) {
  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (apiKey) {
    try {
      const response = await axios2.get("https://api.openweathermap.org/data/2.5/weather", {
        params: {
          q: `${destination.name},IN`,
          appid: apiKey,
          units: "metric"
        },
        timeout: 4e3
      });
      const temp = response.data?.main?.temp;
      const cond = response.data?.weather?.[0]?.description;
      if (typeof temp === "number" && typeof cond === "string") {
        return {
          sourceType: "LIVE_OPENWEATHER_API",
          summary: `Verified live weather in ${destination.name}: ${Math.round(temp)}\xB0C, ${cond}.`,
          temperatureCelsius: Math.round(temp),
          condition: cond,
          disclaimer: "Live data retrieved from OpenWeatherMap API."
        };
      }
    } catch {
    }
  }
  return {
    sourceType: "STORED_SEASONAL_ESTIMATE",
    summary: `Stored seasonal guidance (${destination.bestTimeToVisit}): ${destination.climateSeasonNote}`,
    disclaimer: "Stored TripWise seasonal reference (live weather API key not configured; check live forecast before departure)."
  };
}

// backend/ai/agents/travelResearchAgent.ts
var RESEARCH_AGENT_NAME = "Travel Research Agent";
async function runTravelResearchAgent(params) {
  const startedAt = Date.now();
  const destination = await findDestinationByNameOrSlug(params.destinationNameOrSlug) || await findDestinationByNameOrSlug("jaipur");
  if (!destination) {
    throw new Error("Destination knowledge record not found.");
  }
  const weather = await getDestinationWeatherOrSeasonal(destination);
  const topAttractions = destination.attractions.slice(0, 5).map((a) => ({
    name: a.name,
    category: a.category,
    zone: a.zone,
    bestTime: a.bestTime
  }));
  const deterministicExplanation = `${destination.name} (${destination.state}) is best visited during ${destination.bestTimeToVisit}. ${destination.culturalInfo} ${weather.summary} Key guidance: ${destination.transportGuidance}`;
  const outputBase = {
    destinationName: destination.name,
    destinationSlug: destination.slug,
    bestTimeToVisit: destination.bestTimeToVisit,
    avoidMonths: destination.avoidMonths,
    culturalInfo: destination.culturalInfo,
    localExperiences: destination.localExperiences,
    transportGuidance: destination.transportGuidance,
    precautions: destination.precautions,
    topAttractions,
    weather
  };
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: TRAVEL_RESEARCH_SYSTEM_PROMPT,
      prompt: buildResearchPrompt({
        userQuery: params.userQuery,
        destinationRecord: {
          name: destination.name,
          state: destination.state,
          tagline: destination.tagline,
          bestTimeToVisit: destination.bestTimeToVisit,
          avoidMonths: destination.avoidMonths,
          culturalInfo: destination.culturalInfo,
          localExperiences: destination.localExperiences,
          transportGuidance: destination.transportGuidance,
          precautions: destination.precautions
        },
        weatherInfo: weather
      }),
      timeoutMs: 14e3
    });
    return {
      agentName: RESEARCH_AGENT_NAME,
      data: { ...outputBase, explanation: aiRes.text },
      summary: `Compiled research profile for ${destination.name} (${weather.sourceType}).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt
    };
  } catch (err) {
    return {
      agentName: RESEARCH_AGENT_NAME,
      data: { ...outputBase, explanation: deterministicExplanation },
      summary: `Served stored MongoDB travel research for ${destination.name}.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "AI provider unavailable",
      executionDuration: Date.now() - startedAt
    };
  }
}

// backend/ai/prompts/supportPrompt.ts
var TRAVEL_SUPPORT_SYSTEM_PROMPT = `You are the Travel Support Agent for TripWise.
Assist travelers before and during their trip with tailored packing checklists, pre-departure steps, saved itinerary explanations, and application FAQs.
Base packing items on destination climate, trip duration, and travel style.`;
function buildSupportPrompt(params) {
  return `Traveler support query: "${params.userQuery}"
Destination: ${params.destinationName} (${durationDaysLabel(params.durationDays)})
Climate/activity tags: ${params.tags.join(", ")}
Generated ${params.checklistCount} rule-based packing items.

Write a helpful 2-sentence preparation note highlighting the most important essentials for this trip's duration and terrain.`;
}
function durationDaysLabel(days) {
  return `${days} day${days === 1 ? "" : "s"}`;
}

// backend/ai/agents/travelSupportAgent.ts
var SUPPORT_AGENT_NAME = "Travel Support Agent";
function buildRuleBasedPackingChecklist(params) {
  const days = Math.max(1, params.durationDays || 3);
  const tags = new Set(params.tags.map((t) => t.toLowerCase()));
  const items = [
    { category: "Documents & Essentials", item: "Government photo ID (Aadhaar / Driving License / Passport)", essential: true, packed: false },
    { category: "Documents & Essentials", item: "Confirmed train/bus/flight & stay booking PDFs (offline copy)", essential: true, packed: false },
    { category: "Documents & Essentials", item: "UPI + \u20B91,500\u2013\u20B92,500 emergency small-denomination cash", essential: true, packed: false },
    { category: "Documents & Essentials", item: "10,000+ mAh power bank & charging cables", essential: true, packed: false },
    { category: "Clothing", item: `${Math.min(days + 1, 7)} sets of breathable daily outfits`, essential: true, packed: false },
    { category: "Health & Hygiene", item: "Basic personal first-aid (ORS, pain relief, band-aids, motion-sickness tabs)", essential: true, packed: false },
    { category: "Health & Hygiene", item: "Reusable 1L insulated water bottle & hand sanitizer", essential: true, packed: false }
  ];
  if (tags.has("cold-weather") || tags.has("snow-possible") || tags.has("mountain") || tags.has("cool-weather")) {
    items.push(
      { category: "Mountain & Cold Layers", item: "Insulated windproof jacket or fleece outer layer", essential: true, packed: false },
      { category: "Mountain & Cold Layers", item: "Thermal base layer & woollen socks (especially Oct\u2013Mar)", essential: tags.has("cold-weather"), packed: false },
      { category: "Mountain & Cold Layers", item: "High-grip walking or trekking shoes", essential: true, packed: false },
      { category: "Health & Hygiene", item: "SPF 30+ lip balm and cold cream for high-altitude dryness", essential: false, packed: false }
    );
  }
  if (tags.has("coastal") || tags.has("beach") || tags.has("tropical") || tags.has("humid")) {
    items.push(
      { category: "Coastal & Tropical Gear", item: "Lightweight linen/cotton shirts & quick-dry swimwear", essential: true, packed: false },
      { category: "Coastal & Tropical Gear", item: "SPF 50 broad-spectrum sunscreen & polarized sunglasses", essential: true, packed: false },
      { category: "Coastal & Tropical Gear", item: "Waterproof phone pouch & flip-flops", essential: false, packed: false },
      { category: "Health & Hygiene", item: "Mosquito repellent cream for dusk shorelines & backwaters", essential: true, packed: false }
    );
  }
  if (tags.has("rain-ready")) {
    items.push({ category: "Weather Protection", item: "Compact folding umbrella or packable rain poncho", essential: true, packed: false });
  }
  if (tags.has("modest-attire") || tags.has("spiritual") || tags.has("heritage")) {
    items.push({ category: "Cultural & Temple Prep", item: "Light scarf/stole and slip-on footwear for temple/fort courtyards", essential: false, packed: false });
  }
  return items;
}
async function runTravelSupportAgent(params) {
  const startedAt = Date.now();
  const destination = params.destinationNameOrSlug ? await findDestinationByNameOrSlug(params.destinationNameOrSlug) : null;
  const destinationName = destination?.name || params.destinationNameOrSlug || "your trip";
  const durationDays = params.durationDays || 4;
  const tags = destination?.packingTags || ["walking"];
  const packingChecklist = buildRuleBasedPackingChecklist({ tags, durationDays });
  const preDepartureTips = [
    "Download offline maps for hill passes, coves, and rural transit zones.",
    "Keep digital and physical copies of ID ready for hotel check-ins and two-wheeler rentals.",
    "Review saved itinerary timings and confirm local transport one evening prior."
  ];
  const deterministicExplanation = `Prepared a ${packingChecklist.length}-item packing checklist for ${durationDays} days in ${destinationName} tailored to ${tags.join(", ")} conditions, plus key pre-departure reminders.`;
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: TRAVEL_SUPPORT_SYSTEM_PROMPT,
      prompt: buildSupportPrompt({
        userQuery: params.userQuery,
        destinationName,
        durationDays,
        checklistCount: packingChecklist.length,
        tags
      }),
      timeoutMs: 14e3
    });
    return {
      agentName: SUPPORT_AGENT_NAME,
      data: {
        destinationName,
        durationDays,
        packingChecklist,
        preDepartureTips,
        explanation: aiRes.text
      },
      summary: `Generated ${packingChecklist.length}-item checklist for ${destinationName} (${durationDays} days).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt
    };
  } catch (err) {
    return {
      agentName: SUPPORT_AGENT_NAME,
      data: {
        destinationName,
        durationDays,
        packingChecklist,
        preDepartureTips,
        explanation: deterministicExplanation
      },
      summary: `Generated rule-based ${packingChecklist.length}-item checklist for ${destinationName}.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "AI provider unavailable",
      executionDuration: Date.now() - startedAt
    };
  }
}

// backend/services/conversationService.ts
import { Types as Types4 } from "mongoose";

// backend/models/AgentExecution.ts
import mongoose3, { Schema as Schema2 } from "mongoose";
var AgentExecutionSchema = new Schema2(
  {
    userId: { type: Schema2.Types.ObjectId, ref: "User", index: true },
    conversationId: { type: Schema2.Types.ObjectId, ref: "Conversation", index: true },
    intent: { type: String, required: true },
    agentName: { type: String, required: true, index: true },
    inputSummary: { type: String, required: true, maxlength: 500 },
    executionStatus: {
      type: String,
      enum: ["success", "fallback", "error", "timeout"],
      required: true,
      index: true
    },
    executionDuration: { type: Number, required: true, min: 0 },
    outputSummary: { type: String, required: true, maxlength: 800 },
    errorMessage: { type: String, maxlength: 500 }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
AgentExecutionSchema.index({ userId: 1, createdAt: -1 });
AgentExecutionSchema.index({ conversationId: 1, createdAt: 1 });
var AgentExecution = mongoose3.models.AgentExecution || mongoose3.model("AgentExecution", AgentExecutionSchema);

// backend/models/Conversation.ts
import mongoose4, { Schema as Schema3 } from "mongoose";
var ConversationSchema = new Schema3(
  {
    userId: { type: Schema3.Types.ObjectId, ref: "User", required: true, index: true },
    conversationTitle: { type: String, required: true, trim: true, maxlength: 140 },
    activeContext: {
      destination: String,
      originCity: String,
      durationDays: Number,
      travelers: Number,
      budgetLimit: Number,
      travelStyle: { type: String, enum: ["budget", "balanced", "comfort"] },
      tripId: String
    }
  },
  { timestamps: true }
);
ConversationSchema.index({ userId: 1, updatedAt: -1 });
var Conversation = mongoose4.models.Conversation || mongoose4.model("Conversation", ConversationSchema);

// backend/models/Message.ts
import mongoose5, { Schema as Schema4 } from "mongoose";
var MessageSchema = new Schema4(
  {
    conversationId: { type: Schema4.Types.ObjectId, ref: "Conversation", required: true, index: true },
    userId: { type: Schema4.Types.ObjectId, ref: "User", required: true, index: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 16e3 },
    agentName: { type: String, default: "Travel Assistant Agent" },
    agentsInvolved: { type: [String], default: [] },
    intent: { type: String },
    structuredData: { type: Schema4.Types.Mixed },
    fallbackUsed: { type: Boolean, default: false }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
MessageSchema.index({ conversationId: 1, createdAt: 1 });
MessageSchema.index({ userId: 1, createdAt: -1 });
var Message = mongoose5.models.Message || mongoose5.model("Message", MessageSchema);

// backend/services/conversationService.ts
async function getOrCreateConversation(params) {
  const userObjId = new Types4.ObjectId(params.userId);
  if (params.conversationId && Types4.ObjectId.isValid(params.conversationId)) {
    const existing = await Conversation.findOne({
      _id: new Types4.ObjectId(params.conversationId),
      userId: userObjId
    });
    if (existing) {
      return existing;
    }
  }
  const title = params.titleSeed.trim().slice(0, 64) + (params.titleSeed.trim().length > 64 ? "\u2026" : "");
  return await Conversation.create({
    userId: userObjId,
    conversationTitle: title || "New Trip Consultation",
    activeContext: {}
  });
}
async function updateConversationContext(userId, conversationId, contextPatch) {
  if (!Types4.ObjectId.isValid(userId) || !Types4.ObjectId.isValid(conversationId)) return;
  const cleanedPatch = {};
  for (const [key, val] of Object.entries(contextPatch)) {
    if (val !== void 0 && val !== null && val !== "") {
      cleanedPatch[`activeContext.${key}`] = val;
    }
  }
  if (Object.keys(cleanedPatch).length === 0) return;
  await Conversation.updateOne(
    { _id: new Types4.ObjectId(conversationId), userId: new Types4.ObjectId(userId) },
    { $set: cleanedPatch }
  );
}
async function getRecentMessages(userId, conversationId, limit = 8) {
  if (!Types4.ObjectId.isValid(userId) || !Types4.ObjectId.isValid(conversationId)) return [];
  const rows = await Message.find({
    userId: new Types4.ObjectId(userId),
    conversationId: new Types4.ObjectId(conversationId)
  }).sort({ createdAt: -1 }).limit(limit).lean();
  return rows.reverse();
}
async function saveMessage(params) {
  const msg = await Message.create({
    userId: new Types4.ObjectId(params.userId),
    conversationId: new Types4.ObjectId(params.conversationId),
    role: params.role,
    content: params.content,
    agentName: params.agentName,
    agentsInvolved: params.agentsInvolved || [params.agentName],
    intent: params.intent,
    structuredData: params.structuredData,
    fallbackUsed: params.fallbackUsed ?? false
  });
  await Conversation.updateOne(
    { _id: new Types4.ObjectId(params.conversationId), userId: new Types4.ObjectId(params.userId) },
    { $set: { updatedAt: /* @__PURE__ */ new Date() } }
  );
  return msg;
}
async function listUserConversations(userId) {
  if (!Types4.ObjectId.isValid(userId)) return [];
  return await Conversation.find({ userId: new Types4.ObjectId(userId) }).sort({ updatedAt: -1 }).limit(30).lean();
}
async function getConversationWithMessages(userId, conversationId) {
  if (!Types4.ObjectId.isValid(userId) || !Types4.ObjectId.isValid(conversationId)) {
    return null;
  }
  const conversation = await Conversation.findOne({
    _id: new Types4.ObjectId(conversationId),
    userId: new Types4.ObjectId(userId)
  }).lean();
  if (!conversation) return null;
  const messages = await Message.find({
    conversationId: new Types4.ObjectId(conversationId),
    userId: new Types4.ObjectId(userId)
  }).sort({ createdAt: 1 }).lean();
  return { conversation, messages };
}
async function deleteUserConversation(userId, conversationId) {
  if (!Types4.ObjectId.isValid(userId) || !Types4.ObjectId.isValid(conversationId)) {
    return false;
  }
  const deleted = await Conversation.findOneAndDelete({
    _id: new Types4.ObjectId(conversationId),
    userId: new Types4.ObjectId(userId)
  });
  if (!deleted) return false;
  await Message.deleteMany({
    conversationId: new Types4.ObjectId(conversationId),
    userId: new Types4.ObjectId(userId)
  });
  await AgentExecution.deleteMany({
    conversationId: new Types4.ObjectId(conversationId),
    userId: new Types4.ObjectId(userId)
  });
  return true;
}
async function recordAgentExecutions(logs) {
  if (logs.length === 0) return;
  const docs = logs.map((l) => ({
    userId: l.userId && Types4.ObjectId.isValid(l.userId) ? new Types4.ObjectId(l.userId) : void 0,
    conversationId: l.conversationId && Types4.ObjectId.isValid(l.conversationId) ? new Types4.ObjectId(l.conversationId) : void 0,
    intent: l.intent,
    agentName: l.agentName,
    inputSummary: l.inputSummary.slice(0, 480),
    executionStatus: l.executionStatus,
    executionDuration: Math.max(0, Math.round(l.executionDuration)),
    outputSummary: l.outputSummary.slice(0, 780),
    errorMessage: l.errorMessage?.slice(0, 480)
  }));
  await AgentExecution.insertMany(docs);
}
async function getUserAgentExecutions(userId, conversationId) {
  if (!Types4.ObjectId.isValid(userId)) return [];
  const query = { userId: new Types4.ObjectId(userId) };
  if (conversationId && Types4.ObjectId.isValid(conversationId)) {
    query.conversationId = new Types4.ObjectId(conversationId);
  }
  return await AgentExecution.find(query).sort({ createdAt: -1 }).limit(40).lean();
}

// backend/ai/prompts/travelAssistantPrompt.ts
var TRAVEL_ASSISTANT_SYSTEM_PROMPT = `You are the Travel Assistant Agent inside TripWise, a smart travel planning platform.
Your responsibilities:
1. Understand natural-language travel requests accurately.
2. Extract structured slots: intent, destination, originCity, durationDays, travelers, budgetLimit (INR), travelStyle ('budget' | 'balanced' | 'comfort'), transportMode ('train' | 'bus' | 'flight'), categoryPreference, targetDay (for itinerary modifications), and modificationRequest.
3. Determine if critical details (like duration or traveler count for vague discovery queries) are missing so you can ask a helpful, concise clarifying question.
4. Explain coordinated recommendations clearly without inventing prices, destinations, or live schedules.
5. Keep tone warm, crisp, and practical.`;
function buildAssistantSlotPrompt(params) {
  return `Analyze the user's message and conversation context.
Available destinations in TripWise MongoDB catalog: ${params.availableDestinations.join(", ")}.
Current conversation context: ${JSON.stringify(params.activeContext)}
Recent conversation turns:
${params.historySummary || "None"}

Latest user message: "${params.message}"

Classify the primary intent strictly as one of:
- TRIP_PLANNING (wants a full multi-day trip plan, e.g., "Plan a 4-day Goa trip under 20000")
- DESTINATION_DISCOVERY (asks where to go, e.g., "Suggest mountain destinations under 10000")
- BUDGET_OPTIMIZATION (mentions exceeding budget, reducing costs, expense breakdown, or cheaper alternatives)
- ITINERARY_GENERATION (asks for a day-wise schedule for a named destination)
- ITINERARY_MODIFICATION (asks to change/replace a specific day or activity in an itinerary)
- DESTINATION_RESEARCH (asks about best time to visit, culture, weather, safety, local food, or transport)
- PACKING_AND_SUPPORT (asks what to pack, checklist, pre-departure tips, or app FAQ)
- GENERAL_ASSISTANT (greetings, follow-up questions, clarifying preferences)

Also note whether critical trip parameters are missing for a vague request (e.g., user says "I want to travel somewhere with mountains within 10000" without specifying duration or travelers \u2014 set needsClarification=true and provide a friendly 1-sentence question). If the user asks a specific question or gives destination+duration, set needsClarification=false.`;
}
function buildAssistantSynthesisPrompt(params) {
  return `User request: "${params.userMessage}"
Detected intent: ${params.intent}
Verified backend results from TripWise specialized agents:
${params.factsSummary}

Write a clear, helpful 2-4 sentence summary explaining these verified results to the traveler. Clearly distinguish estimated costs as estimates in INR (\u20B9). Never invent destinations, prices, or live schedules not present in the verified backend results.`;
}

// backend/ai/agents/travelAssistantAgent.ts
var TRAVEL_ASSISTANT_AGENT_NAME = "Travel Assistant Agent";
var SLOT_SCHEMA = {
  type: "object",
  properties: {
    intent: {
      type: "string",
      enum: [
        "TRIP_PLANNING",
        "DESTINATION_DISCOVERY",
        "BUDGET_OPTIMIZATION",
        "ITINERARY_GENERATION",
        "ITINERARY_MODIFICATION",
        "DESTINATION_RESEARCH",
        "PACKING_AND_SUPPORT",
        "GENERAL_ASSISTANT"
      ]
    },
    destination: { type: "string" },
    originCity: { type: "string" },
    durationDays: { type: "integer" },
    travelers: { type: "integer" },
    budgetLimit: { type: "number" },
    travelStyle: { type: "string", enum: ["budget", "balanced", "comfort"] },
    transportMode: { type: "string", enum: ["train", "bus", "flight"] },
    categoryPreference: { type: "string" },
    targetDay: { type: "integer" },
    modificationRequest: { type: "string" },
    needsClarification: { type: "boolean" },
    clarificationQuestion: { type: "string" }
  },
  required: ["intent", "needsClarification"]
};
var KNOWN_DESTINATIONS = ["Goa", "Ooty", "Jaipur", "Manali", "Alleppey", "Rishikesh", "Udaipur", "Coorg"];
var KNOWN_HUBS = ["Bengaluru", "Bangalore", "Mumbai", "Delhi", "Chennai", "Hyderabad", "Kolkata", "Chandigarh"];
async function runTravelAssistantExtraction(params) {
  const startedAt = Date.now();
  const prompt = buildAssistantSlotPrompt(params);
  try {
    const aiRes = await generateStructuredWithProvider({
      systemInstruction: TRAVEL_ASSISTANT_SYSTEM_PROMPT,
      prompt,
      schema: SLOT_SCHEMA,
      timeoutMs: 14e3
    });
    const slots = aiRes.structured;
    const merged = {
      intent: slots.intent,
      destination: slots.destination || params.activeContext.destination,
      originCity: slots.originCity || params.activeContext.originCity,
      durationDays: slots.durationDays || params.activeContext.durationDays,
      travelers: slots.travelers || params.activeContext.travelers,
      budgetLimit: slots.budgetLimit || params.activeContext.budgetLimit,
      travelStyle: slots.travelStyle || params.activeContext.travelStyle,
      transportMode: slots.transportMode,
      categoryPreference: slots.categoryPreference,
      targetDay: slots.targetDay,
      modificationRequest: slots.modificationRequest,
      needsClarification: Boolean(slots.needsClarification),
      clarificationQuestion: slots.clarificationQuestion
    };
    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: merged,
      summary: `Classified intent=${merged.intent}${merged.destination ? `, destination=${merged.destination}` : ""}`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt
    };
  } catch (err) {
    const fallbackSlots = deterministicExtractSlots(params.message, params.activeContext);
    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: fallbackSlots,
      summary: `Deterministic NLU extracted intent=${fallbackSlots.intent}`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "AI provider unavailable",
      executionDuration: Date.now() - startedAt
    };
  }
}
async function runTravelAssistantSynthesis(params) {
  const startedAt = Date.now();
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: TRAVEL_ASSISTANT_SYSTEM_PROMPT,
      prompt: buildAssistantSynthesisPrompt({
        userMessage: params.userMessage,
        intent: params.intent,
        factsSummary: params.factsSummary
      }),
      timeoutMs: 14e3
    });
    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: { message: aiRes.text },
      summary: "Synthesized conversational summary from verified agent outputs.",
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt
    };
  } catch (err) {
    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: { message: params.deterministicMessage },
      summary: "Used deterministic template summary for coordinated response.",
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "AI provider unavailable",
      executionDuration: Date.now() - startedAt
    };
  }
}
function deterministicExtractSlots(message, activeContext) {
  const lower = message.toLowerCase();
  const matchedDest = KNOWN_DESTINATIONS.find((d) => lower.includes(d.toLowerCase())) || activeContext.destination;
  let originCity = activeContext.originCity;
  for (const hub of KNOWN_HUBS) {
    if (new RegExp(`from\\s+${hub.toLowerCase()}`, "i").test(lower)) {
      originCity = hub === "Bangalore" ? "Bengaluru" : hub;
      break;
    }
  }
  let durationDays = activeContext.durationDays;
  const dayMatch = lower.match(/(\d{1,2})\s*-?\s*days?/i);
  if (dayMatch) {
    durationDays = Math.min(21, Math.max(1, parseInt(dayMatch[1], 10)));
  } else if (/\bfive\s+days?\b/.test(lower)) {
    durationDays = 5;
  } else if (/\bfour\s+days?\b/.test(lower)) {
    durationDays = 4;
  } else if (/\bthree\s+days?\b/.test(lower)) {
    durationDays = 3;
  } else if (/\btwo\s+days?\b/.test(lower)) {
    durationDays = 2;
  }
  let travelers = activeContext.travelers;
  const travMatch = lower.match(/(\d{1,2})\s*(?:people|persons|travelers|travellers|guests|friends)/i);
  if (travMatch) {
    travelers = Math.min(20, Math.max(1, parseInt(travMatch[1], 10)));
  } else if (/\bcouple\b|\b2 of us\b|\btwo of us\b/.test(lower)) {
    travelers = 2;
  } else if (/\bsolo\b|\balone\b/.test(lower)) {
    travelers = 1;
  } else if (/\bfamily\b/.test(lower)) {
    travelers = 4;
  }
  let budgetLimit = activeContext.budgetLimit;
  const kMatch = lower.match(/(?:rs\.?|₹|inr|under|within|budget\s*(?:of|is)?)\s*(\d{1,3})\s*k\b/i);
  const numMatch = lower.match(/(?:rs\.?|₹|inr|under|within|budget\s*(?:of|is)?)\s*([\d,]{4,7})/i);
  if (kMatch) {
    budgetLimit = parseInt(kMatch[1], 10) * 1e3;
  } else if (numMatch) {
    budgetLimit = parseInt(numMatch[1].replace(/,/g, ""), 10);
  }
  let categoryPreference;
  if (/mountain|hill|snow|trek|valley|cold/.test(lower)) categoryPreference = "mountain";
  else if (/beach|coast|sea|island|shore/.test(lower)) categoryPreference = "coastal";
  else if (/heritage|fort|palace|history|royal/.test(lower)) categoryPreference = "heritage";
  else if (/backwater|lake|houseboat|lagoon/.test(lower)) categoryPreference = "backwaters";
  else if (/spiritual|yoga|temple|ghat|ashram/.test(lower)) categoryPreference = "spiritual";
  let travelStyle = activeContext.travelStyle;
  if (/luxury|comfort|resort/.test(lower)) travelStyle = "comfort";
  else if (/cheap|budget|backpack|affordable/.test(lower)) travelStyle = "budget";
  let transportMode;
  if (/flight|fly|plane/.test(lower)) transportMode = "flight";
  else if (/bus|volvo/.test(lower)) transportMode = "bus";
  else if (/train|rail/.test(lower)) transportMode = "train";
  let targetDay;
  const targetDayMatch = lower.match(/day\s*(\d{1,2})|(?:first|1st)\s*day|(?:second|2nd)\s*day|(?:third|3rd)\s*day/i);
  if (targetDayMatch) {
    if (targetDayMatch[1]) targetDay = parseInt(targetDayMatch[1], 10);
    else if (/first|1st/.test(targetDayMatch[0])) targetDay = 1;
    else if (/second|2nd/.test(targetDayMatch[0])) targetDay = 2;
    else if (/third|3rd/.test(targetDayMatch[0])) targetDay = 3;
  }
  let intent = "GENERAL_ASSISTANT";
  let needsClarification = false;
  let clarificationQuestion;
  if (/replace|modify|change|swap|update.*(?:day|itinerary|schedule)/i.test(lower)) {
    intent = "ITINERARY_MODIFICATION";
  } else if (/pack|checklist|bring|wear|luggage|pre-departure|faq|how to use/i.test(lower)) {
    intent = "PACKING_AND_SUPPORT";
  } else if (/exceed|over\s*budget|reduce|save\s*money|cheaper|breakdown|cost|expense|budget/i.test(lower) && matchedDest && !/plan\s+a|suggest|recommend/i.test(lower)) {
    intent = "BUDGET_OPTIMIZATION";
  } else if (/itinerary|day-?wise|schedule|day\s*1/i.test(lower)) {
    intent = "ITINERARY_GENERATION";
  } else if (/best time|weather|culture|food|safe|precaution|transport|how to reach|tell me about|research|highlights/i.test(lower)) {
    intent = "DESTINATION_RESEARCH";
  } else if (/suggest|recommend|where\s*(?:should|can)\s*i\s*go|places?\s*(?:under|within|near|with)|destinations?/i.test(lower)) {
    intent = "DESTINATION_DISCOVERY";
  } else if (/plan\s+(?:a|my)?\s*.*trip|plan.*(?:day|under|to)|trip\s+to/i.test(lower) || matchedDest && durationDays) {
    intent = "TRIP_PLANNING";
  } else if ((categoryPreference || budgetLimit) && !matchedDest && !durationDays && !travelers) {
    intent = "GENERAL_ASSISTANT";
    needsClarification = true;
    clarificationQuestion = `Great! I can help you find a ${categoryPreference || "great"} destination${budgetLimit ? ` within \u20B9${budgetLimit.toLocaleString("en-IN")}` : ""}. How many days are you planning to travel, and how many people will be joining?`;
  } else if (matchedDest) {
    intent = "TRIP_PLANNING";
  }
  return {
    intent,
    destination: matchedDest,
    originCity,
    durationDays,
    travelers,
    budgetLimit,
    travelStyle,
    transportMode,
    categoryPreference,
    targetDay: targetDay || 2,
    modificationRequest: intent === "ITINERARY_MODIFICATION" ? message : void 0,
    needsClarification,
    clarificationQuestion
  };
}

// backend/ai/tools/tripManagementTool.ts
import { Types as Types6 } from "mongoose";

// backend/models/Trip.ts
import mongoose6, { Schema as Schema5 } from "mongoose";
var ItineraryActivitySchema = new Schema5(
  {
    timeSlot: { type: String, required: true },
    title: { type: String, required: true },
    zone: { type: String, required: true },
    category: { type: String, required: true },
    estimatedCost: { type: Number, required: true, min: 0 },
    notes: { type: String, default: "" }
  },
  { _id: false }
);
var ItineraryDaySchema = new Schema5(
  {
    day: { type: Number, required: true },
    theme: { type: String, required: true },
    activities: { type: [ItineraryActivitySchema], default: [] },
    meals: { type: String, default: "" },
    restNote: { type: String, default: "" },
    estimatedDayCost: { type: Number, default: 0 }
  },
  { _id: false }
);
var PackingItemSchema = new Schema5(
  {
    category: { type: String, required: true },
    item: { type: String, required: true },
    essential: { type: Boolean, default: true },
    packed: { type: Boolean, default: false }
  },
  { _id: false }
);
var TripSchema = new Schema5(
  {
    userId: { type: Schema5.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    destinationSlug: { type: String, required: true, index: true },
    destinationName: { type: String, required: true },
    originCity: { type: String, default: "Bengaluru" },
    durationDays: { type: Number, required: true, min: 1, max: 21 },
    travelers: { type: Number, required: true, min: 1, max: 20 },
    budgetLimit: { type: Number, required: true, min: 1e3 },
    budgetCurrency: { type: String, default: "INR" },
    travelStyle: { type: String, enum: ["budget", "balanced", "comfort"], default: "balanced" },
    transportMode: { type: String, enum: ["train", "bus", "flight"], default: "train" },
    expenses: {
      transport: { type: Number, required: true, min: 0 },
      accommodation: { type: Number, required: true, min: 0 },
      food: { type: Number, required: true, min: 0 },
      sightseeing: { type: Number, required: true, min: 0 },
      miscellaneous: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 0 }
    },
    itinerary: { type: [ItineraryDaySchema], default: [] },
    packingList: { type: [PackingItemSchema], default: [] },
    researchSummary: {
      bestTimeToVisit: String,
      culturalNote: String,
      transportGuidance: String,
      precautions: [String]
    },
    status: { type: String, enum: ["draft", "planned", "completed"], default: "planned" },
    aiGenerated: { type: Boolean, default: false }
  },
  { timestamps: true }
);
TripSchema.index({ userId: 1, createdAt: -1 });
var Trip = mongoose6.models.Trip || mongoose6.model("Trip", TripSchema);

// backend/ai/tools/tripManagementTool.ts
async function getUserTrips(userId) {
  if (!Types6.ObjectId.isValid(userId)) return [];
  return await Trip.find({ userId: new Types6.ObjectId(userId) }).sort({ updatedAt: -1 }).lean();
}
async function getUserTripById(userId, tripId) {
  if (!Types6.ObjectId.isValid(userId) || !Types6.ObjectId.isValid(tripId)) {
    return null;
  }
  const trip = await Trip.findOne({
    _id: new Types6.ObjectId(tripId),
    userId: new Types6.ObjectId(userId)
  }).lean();
  return trip ?? null;
}

// backend/ai/validators/aiResponseValidator.ts
import { z } from "zod";
var TravelIntentEnum = z.enum([
  "TRIP_PLANNING",
  "DESTINATION_DISCOVERY",
  "BUDGET_OPTIMIZATION",
  "ITINERARY_GENERATION",
  "ITINERARY_MODIFICATION",
  "DESTINATION_RESEARCH",
  "PACKING_AND_SUPPORT",
  "GENERAL_ASSISTANT"
]);
var OrchestratedResponseSchema = z.object({
  success: z.boolean(),
  conversationId: z.string(),
  intent: TravelIntentEnum,
  agentsInvolved: z.array(z.string()).min(1),
  handledBy: z.string().min(1),
  fallbackUsed: z.boolean(),
  fallbackReason: z.string().optional(),
  requiresConfirmation: z.boolean(),
  response: z.object({
    message: z.string().min(1).max(8e3),
    destination: z.string().optional(),
    destinationSlug: z.string().optional(),
    duration: z.number().int().min(1).max(21).optional(),
    travelers: z.number().int().min(1).max(20).optional(),
    originCity: z.string().optional(),
    estimatedBudget: z.number().nonnegative().optional(),
    budgetLimit: z.number().nonnegative().optional(),
    budgetCurrency: z.string().default("INR"),
    budgetBreakdown: z.object({
      transport: z.number().nonnegative(),
      accommodation: z.number().nonnegative(),
      food: z.number().nonnegative(),
      sightseeing: z.number().nonnegative(),
      miscellaneous: z.number().nonnegative(),
      total: z.number().nonnegative(),
      perPersonTotal: z.number().nonnegative().optional(),
      withinBudget: z.boolean().optional(),
      overBudgetBy: z.number().nonnegative().optional(),
      alternatives: z.array(z.any()).optional()
    }).optional(),
    recommendations: z.array(z.any()).default([]),
    itinerary: z.array(z.any()).default([]),
    research: z.any().optional(),
    packingChecklist: z.array(z.any()).optional(),
    suggestions: z.array(z.string()).default([]),
    proposedTripDraft: z.any().optional(),
    proposedModification: z.any().optional()
  })
});
function sanitizeText(value) {
  return value.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "").trim();
}
function validateAndSanitizeOrchestratedResponse(payload) {
  const parsed = OrchestratedResponseSchema.parse(payload);
  return {
    ...parsed,
    response: {
      ...parsed.response,
      message: sanitizeText(parsed.response.message),
      suggestions: parsed.response.suggestions.map(sanitizeText).slice(0, 6)
    }
  };
}

// backend/ai/orchestrator/aiOrchestrator.ts
function buildSuggestionsForIntent(intent, destination) {
  const destLabel = destination || "Goa";
  switch (intent) {
    case "DESTINATION_DISCOVERY":
      return [
        `Plan a 4-day ${destLabel} trip under \u20B918,000`,
        `What is the best time to visit ${destLabel}?`,
        `Create a packing list for ${destLabel}`
      ];
    case "BUDGET_OPTIMIZATION":
      return [
        `Generate a 3-day itinerary for ${destLabel}`,
        `Show packing essentials for ${destLabel}`,
        `Compare ${destLabel} with Ooty under \u20B915,000`
      ];
    case "ITINERARY_GENERATION":
    case "ITINERARY_MODIFICATION":
      return [
        `Replace Day 2 sightseeing with adventure activities`,
        `Optimize this ${destLabel} trip budget`,
        `Create a packing checklist for ${destLabel}`
      ];
    case "DESTINATION_RESEARCH":
      return [
        `Plan a 3-day itinerary for ${destLabel}`,
        `Estimate budget for ${destLabel} for 2 travelers`,
        `What should I pack for ${destLabel}?`
      ];
    case "PACKING_AND_SUPPORT":
      return [
        `Check local transport & precautions for ${destLabel}`,
        `Build a 4-day ${destLabel} itinerary`
      ];
    default:
      return [
        `Plan a 4-day Goa trip under \u20B920,000`,
        `Suggest mountain destinations under \u20B912,000`,
        `Create a 3-day itinerary for Ooty`
      ];
  }
}
async function orchestrateChatRequest(input) {
  const executionLogs = [];
  const agentsInvolved = /* @__PURE__ */ new Set([TRAVEL_ASSISTANT_AGENT_NAME]);
  let fallbackUsed = false;
  let fallbackReason;
  let conversationId = input.conversationId || "ephemeral-session";
  let activeContext = { ...input.contextOverrides || {} };
  let historySummary = "";
  if (input.userId) {
    const conv = await getOrCreateConversation({
      userId: input.userId,
      conversationId: input.conversationId,
      titleSeed: input.message
    });
    conversationId = conv._id.toString();
    activeContext = {
      ...conv.activeContext || {},
      ...input.contextOverrides || {}
    };
    const recent = await getRecentMessages(input.userId, conversationId, 6);
    historySummary = recent.map((m) => `${m.role === "user" ? "User" : m.agentName}: ${m.content}`).join("\n");
    await saveMessage({
      userId: input.userId,
      conversationId,
      role: "user",
      content: input.message,
      agentName: "User"
    });
  }
  const destNames = (await Destination.find({}, "name").lean()).map(
    (d) => d.name
  );
  const extractResult = await runTravelAssistantExtraction({
    message: input.message,
    historySummary,
    activeContext,
    availableDestinations: destNames
  });
  if (extractResult.fallbackUsed) {
    fallbackUsed = true;
    fallbackReason = extractResult.fallbackReason;
  }
  executionLogs.push({
    userId: input.userId,
    conversationId: input.userId ? conversationId : void 0,
    intent: extractResult.data.intent,
    agentName: extractResult.agentName,
    inputSummary: input.message,
    executionStatus: extractResult.fallbackUsed ? "fallback" : "success",
    executionDuration: extractResult.executionDuration,
    outputSummary: extractResult.summary,
    errorMessage: extractResult.fallbackReason
  });
  const slots = extractResult.data;
  const intent = slots.intent;
  if (input.userId) {
    await updateConversationContext(input.userId, conversationId, {
      destination: slots.destination,
      originCity: slots.originCity,
      durationDays: slots.durationDays,
      travelers: slots.travelers,
      budgetLimit: slots.budgetLimit,
      travelStyle: slots.travelStyle,
      tripId: input.contextOverrides?.tripId
    });
  }
  if (slots.needsClarification && slots.clarificationQuestion) {
    const responsePayload = validateAndSanitizeOrchestratedResponse({
      success: true,
      conversationId,
      intent,
      agentsInvolved: [TRAVEL_ASSISTANT_AGENT_NAME],
      handledBy: TRAVEL_ASSISTANT_AGENT_NAME,
      fallbackUsed,
      fallbackReason,
      requiresConfirmation: false,
      response: {
        message: slots.clarificationQuestion,
        budgetCurrency: "INR",
        recommendations: [],
        itinerary: [],
        suggestions: buildSuggestionsForIntent(intent, slots.destination)
      }
    });
    if (input.userId) {
      await saveMessage({
        userId: input.userId,
        conversationId,
        role: "assistant",
        content: responsePayload.response.message,
        agentName: TRAVEL_ASSISTANT_AGENT_NAME,
        agentsInvolved: responsePayload.agentsInvolved,
        intent,
        structuredData: responsePayload.response,
        fallbackUsed
      });
      await recordAgentExecutions(executionLogs);
    }
    return responsePayload;
  }
  const durationDays = slots.durationDays || 3;
  const travelers = slots.travelers || 2;
  const originCity = slots.originCity || "Bengaluru";
  const budgetLimit = slots.budgetLimit || 2e4;
  const travelStyle = slots.travelStyle || "balanced";
  const transportMode = slots.transportMode || "train";
  let selectedDestination = slots.destination;
  let recommendations = [];
  let budgetBreakdown;
  let itinerary = [];
  let research;
  let packingChecklist;
  let proposedTripDraft;
  let proposedModification;
  let requiresConfirmation = false;
  let handledBy = TRAVEL_ASSISTANT_AGENT_NAME;
  const factsParts = [];
  let deterministicMessage = "";
  if (intent === "DESTINATION_DISCOVERY") {
    const destRes = await runDestinationRecommendationAgent({
      userQuery: input.message,
      budgetLimit,
      durationDays,
      travelers,
      originCity,
      category: slots.categoryPreference,
      preferences: slots.categoryPreference ? [slots.categoryPreference] : [],
      limit: 4
    });
    agentsInvolved.add(DESTINATION_AGENT_NAME);
    handledBy = DESTINATION_AGENT_NAME;
    if (destRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || destRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : void 0,
      intent,
      agentName: destRes.agentName,
      inputSummary: `Budget \u20B9${budgetLimit}, ${durationDays}d, ${travelers} travelers`,
      executionStatus: destRes.fallbackUsed ? "fallback" : "success",
      executionDuration: destRes.executionDuration,
      outputSummary: destRes.summary,
      errorMessage: destRes.fallbackReason
    });
    recommendations = destRes.data.recommendations;
    selectedDestination = destRes.data.recommendations[0]?.name || selectedDestination;
    deterministicMessage = destRes.data.explanation;
    factsParts.push(destRes.data.explanation);
  } else if (intent === "BUDGET_OPTIMIZATION") {
    const targetDest = selectedDestination || "Goa";
    const budgetRes = await runBudgetOptimizationAgent({
      userQuery: input.message,
      destinationNameOrSlug: targetDest,
      durationDays,
      travelers,
      originCity,
      travelStyle,
      transportMode,
      budgetLimit
    });
    agentsInvolved.add(BUDGET_AGENT_NAME);
    handledBy = BUDGET_AGENT_NAME;
    if (budgetRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || budgetRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : void 0,
      intent,
      agentName: budgetRes.agentName,
      inputSummary: `${targetDest}, \u20B9${budgetLimit}, ${durationDays}d`,
      executionStatus: budgetRes.fallbackUsed ? "fallback" : "success",
      executionDuration: budgetRes.executionDuration,
      outputSummary: budgetRes.summary,
      errorMessage: budgetRes.fallbackReason
    });
    const calc = budgetRes.data.calculation;
    selectedDestination = calc.destinationName;
    budgetBreakdown = {
      ...calc.expenses,
      perPersonTotal: calc.perPersonTotal,
      withinBudget: calc.withinBudget,
      overBudgetBy: calc.overBudgetBy,
      alternatives: calc.alternatives
    };
    requiresConfirmation = true;
    deterministicMessage = budgetRes.data.explanation;
    factsParts.push(budgetRes.data.explanation);
  } else if (intent === "ITINERARY_GENERATION") {
    const targetDest = selectedDestination || "Ooty";
    const itinRes = await runItineraryPlanningAgent({
      destinationNameOrSlug: targetDest,
      durationDays,
      travelers,
      preferences: slots.categoryPreference ? [slots.categoryPreference] : [],
      budgetTier: travelStyle
    });
    agentsInvolved.add(ITINERARY_AGENT_NAME);
    handledBy = ITINERARY_AGENT_NAME;
    if (itinRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || itinRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : void 0,
      intent,
      agentName: itinRes.agentName,
      inputSummary: `${targetDest}, ${durationDays}d`,
      executionStatus: itinRes.fallbackUsed ? "fallback" : "success",
      executionDuration: itinRes.executionDuration,
      outputSummary: itinRes.summary,
      errorMessage: itinRes.fallbackReason
    });
    selectedDestination = itinRes.data.destinationName;
    itinerary = itinRes.data.itinerary;
    requiresConfirmation = true;
    deterministicMessage = itinRes.data.explanation;
    factsParts.push(itinRes.data.explanation);
  } else if (intent === "ITINERARY_MODIFICATION") {
    let existingTrip = input.userId && input.contextOverrides?.tripId ? await getUserTripById(input.userId, input.contextOverrides.tripId) : null;
    if (!existingTrip && input.userId) {
      const userTrips = await getUserTrips(input.userId);
      existingTrip = (selectedDestination ? userTrips.find(
        (t) => t.destinationName.toLowerCase().includes(selectedDestination.toLowerCase())
      ) : userTrips[0]) || null;
    }
    const targetDest = existingTrip?.destinationName || selectedDestination || "Ooty";
    const baseDuration = existingTrip?.durationDays || durationDays;
    let baseItinerary = existingTrip?.itinerary;
    if (!baseItinerary || baseItinerary.length === 0) {
      const initialItin = await runItineraryPlanningAgent({
        destinationNameOrSlug: targetDest,
        durationDays: baseDuration,
        travelers: existingTrip?.travelers || travelers
      });
      baseItinerary = initialItin.data.itinerary;
    }
    const modRes = await runItineraryPlanningAgent({
      destinationNameOrSlug: targetDest,
      durationDays: baseDuration,
      travelers: existingTrip?.travelers || travelers,
      existingItinerary: baseItinerary,
      targetDay: slots.targetDay || 2,
      modificationRequest: slots.modificationRequest || input.message
    });
    agentsInvolved.add(ITINERARY_AGENT_NAME);
    handledBy = ITINERARY_AGENT_NAME;
    if (modRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || modRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : void 0,
      intent,
      agentName: modRes.agentName,
      inputSummary: `Modify Day ${slots.targetDay || 2} of ${targetDest}`,
      executionStatus: modRes.fallbackUsed ? "fallback" : "success",
      executionDuration: modRes.executionDuration,
      outputSummary: modRes.summary,
      errorMessage: modRes.fallbackReason
    });
    selectedDestination = modRes.data.destinationName;
    itinerary = modRes.data.itinerary;
    requiresConfirmation = true;
    proposedModification = {
      tripId: existingTrip?._id?.toString(),
      targetDay: modRes.data.targetDay || 2,
      costDelta: modRes.data.costDelta || 0,
      updatedItinerary: modRes.data.itinerary
    };
    deterministicMessage = modRes.data.explanation;
    factsParts.push(modRes.data.explanation);
  } else if (intent === "DESTINATION_RESEARCH") {
    const targetDest = selectedDestination || "Jaipur";
    const researchRes = await runTravelResearchAgent({
      userQuery: input.message,
      destinationNameOrSlug: targetDest
    });
    agentsInvolved.add(RESEARCH_AGENT_NAME);
    handledBy = RESEARCH_AGENT_NAME;
    if (researchRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || researchRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : void 0,
      intent,
      agentName: researchRes.agentName,
      inputSummary: `Research ${targetDest}`,
      executionStatus: researchRes.fallbackUsed ? "fallback" : "success",
      executionDuration: researchRes.executionDuration,
      outputSummary: researchRes.summary,
      errorMessage: researchRes.fallbackReason
    });
    selectedDestination = researchRes.data.destinationName;
    research = researchRes.data;
    deterministicMessage = researchRes.data.explanation;
    factsParts.push(researchRes.data.explanation);
  } else if (intent === "PACKING_AND_SUPPORT") {
    const targetDest = selectedDestination || "Manali";
    const supportRes = await runTravelSupportAgent({
      userQuery: input.message,
      destinationNameOrSlug: targetDest,
      durationDays
    });
    agentsInvolved.add(SUPPORT_AGENT_NAME);
    handledBy = SUPPORT_AGENT_NAME;
    if (supportRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || supportRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : void 0,
      intent,
      agentName: supportRes.agentName,
      inputSummary: `Packing checklist for ${targetDest} (${durationDays}d)`,
      executionStatus: supportRes.fallbackUsed ? "fallback" : "success",
      executionDuration: supportRes.executionDuration,
      outputSummary: supportRes.summary,
      errorMessage: supportRes.fallbackReason
    });
    selectedDestination = supportRes.data.destinationName;
    packingChecklist = supportRes.data.packingChecklist;
    deterministicMessage = supportRes.data.explanation;
    factsParts.push(supportRes.data.explanation);
  } else if (intent === "TRIP_PLANNING") {
    if (!selectedDestination) {
      const destRes = await runDestinationRecommendationAgent({
        userQuery: input.message,
        budgetLimit,
        durationDays,
        travelers,
        originCity,
        category: slots.categoryPreference,
        limit: 3
      });
      agentsInvolved.add(DESTINATION_AGENT_NAME);
      if (destRes.fallbackUsed) {
        fallbackUsed = true;
        fallbackReason = fallbackReason || destRes.fallbackReason;
      }
      executionLogs.push({
        userId: input.userId,
        conversationId: input.userId ? conversationId : void 0,
        intent,
        agentName: destRes.agentName,
        inputSummary: `Find destination under \u20B9${budgetLimit}`,
        executionStatus: destRes.fallbackUsed ? "fallback" : "success",
        executionDuration: destRes.executionDuration,
        outputSummary: destRes.summary,
        errorMessage: destRes.fallbackReason
      });
      recommendations = destRes.data.recommendations;
      selectedDestination = destRes.data.recommendations[0]?.name || "Goa";
    } else {
      const destRes = await runDestinationRecommendationAgent({
        userQuery: selectedDestination,
        budgetLimit,
        durationDays,
        travelers,
        originCity,
        limit: 3
      });
      agentsInvolved.add(DESTINATION_AGENT_NAME);
      recommendations = destRes.data.recommendations;
      executionLogs.push({
        userId: input.userId,
        conversationId: input.userId ? conversationId : void 0,
        intent,
        agentName: destRes.agentName,
        inputSummary: `Evaluate ${selectedDestination} against alternatives`,
        executionStatus: destRes.fallbackUsed ? "fallback" : "success",
        executionDuration: destRes.executionDuration,
        outputSummary: destRes.summary
      });
    }
    let effectiveStyle = travelStyle;
    if (!slots.travelStyle && !input.contextOverrides?.travelStyle && slots.budgetLimit) {
      const probeBalanced = await runBudgetOptimizationAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination,
        durationDays,
        travelers,
        originCity,
        travelStyle: "balanced",
        transportMode,
        budgetLimit
      });
      if (!probeBalanced.data.calculation.withinBudget) {
        effectiveStyle = "budget";
      }
    }
    const [budgetRes, itinRes, researchRes, supportRes] = await Promise.all([
      runBudgetOptimizationAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination,
        durationDays,
        travelers,
        originCity,
        travelStyle: effectiveStyle,
        transportMode,
        budgetLimit
      }),
      runItineraryPlanningAgent({
        destinationNameOrSlug: selectedDestination,
        durationDays,
        travelers,
        preferences: slots.categoryPreference ? [slots.categoryPreference] : [],
        budgetTier: effectiveStyle
      }),
      runTravelResearchAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination
      }),
      runTravelSupportAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination,
        durationDays
      })
    ]);
    for (const r of [budgetRes, itinRes, researchRes, supportRes]) {
      agentsInvolved.add(r.agentName);
      if (r.fallbackUsed) {
        fallbackUsed = true;
        fallbackReason = fallbackReason || r.fallbackReason;
      }
      executionLogs.push({
        userId: input.userId,
        conversationId: input.userId ? conversationId : void 0,
        intent,
        agentName: r.agentName,
        inputSummary: `${selectedDestination}, ${durationDays}d, \u20B9${budgetLimit}`,
        executionStatus: r.fallbackUsed ? "fallback" : "success",
        executionDuration: r.executionDuration,
        outputSummary: r.summary,
        errorMessage: r.fallbackReason
      });
    }
    const calc = budgetRes.data.calculation;
    selectedDestination = calc.destinationName;
    budgetBreakdown = {
      ...calc.expenses,
      perPersonTotal: calc.perPersonTotal,
      withinBudget: calc.withinBudget,
      overBudgetBy: calc.overBudgetBy,
      alternatives: calc.alternatives
    };
    itinerary = itinRes.data.itinerary;
    research = researchRes.data;
    packingChecklist = supportRes.data.packingChecklist;
    requiresConfirmation = true;
    handledBy = `AI Orchestrator (${Array.from(agentsInvolved).length} Agents)`;
    proposedTripDraft = {
      title: `${durationDays}-Day ${calc.destinationName} Trip`,
      destinationSlug: calc.destinationSlug,
      destinationName: calc.destinationName,
      originCity: calc.originCity,
      durationDays,
      travelers,
      budgetLimit,
      budgetCurrency: "INR",
      travelStyle: effectiveStyle,
      transportMode,
      expenses: calc.expenses,
      itinerary: itinRes.data.itinerary,
      packingList: supportRes.data.packingChecklist,
      researchSummary: {
        bestTimeToVisit: researchRes.data.bestTimeToVisit,
        culturalNote: researchRes.data.culturalInfo,
        transportGuidance: researchRes.data.transportGuidance,
        precautions: researchRes.data.precautions
      },
      aiGenerated: true
    };
    deterministicMessage = `I have prepared a ${durationDays}-day travel plan for ${calc.destinationName} (${travelers} traveler${travelers > 1 ? "s" : ""} from ${calc.originCity}). Estimated total cost is \u20B9${calc.expenses.total.toLocaleString("en-IN")} (${calc.withinBudget ? "within" : `exceeds by \u20B9${calc.overBudgetBy.toLocaleString("en-IN")}`} your \u20B9${budgetLimit.toLocaleString("en-IN")} budget), paired with a zone-grouped itinerary, destination notes, and a ${supportRes.data.packingChecklist.length}-item packing checklist. Review and confirm when ready to save.`;
    factsParts.push(budgetRes.data.explanation, itinRes.data.explanation);
  } else {
    deterministicMessage = 'I can help you discover destinations in India, optimize your trip budget in INR, build day-wise itineraries, research local culture and seasons, or prepare a packing checklist. Try asking: "Plan a 4-day Goa trip under \u20B920,000" or "Suggest mountain destinations under \u20B912,000".';
    factsParts.push(deterministicMessage);
  }
  let finalMessage = deterministicMessage;
  if (intent === "TRIP_PLANNING" && factsParts.length > 0) {
    const synth = await runTravelAssistantSynthesis({
      userMessage: input.message,
      intent,
      factsSummary: factsParts.join("\n"),
      deterministicMessage
    });
    finalMessage = synth.data.message;
  }
  const estimatedBudget = budgetBreakdown?.total ?? recommendations[0]?.estimatedCost;
  const validated = validateAndSanitizeOrchestratedResponse({
    success: true,
    conversationId,
    intent,
    agentsInvolved: Array.from(agentsInvolved),
    handledBy,
    fallbackUsed,
    fallbackReason,
    requiresConfirmation,
    response: {
      message: finalMessage,
      destination: selectedDestination,
      destinationSlug: proposedTripDraft?.destinationSlug || selectedDestination?.toLowerCase().replace(/\s+/g, "-"),
      duration: durationDays,
      travelers,
      originCity,
      estimatedBudget,
      budgetLimit,
      budgetCurrency: "INR",
      budgetBreakdown,
      recommendations,
      itinerary,
      research,
      packingChecklist,
      suggestions: buildSuggestionsForIntent(intent, selectedDestination),
      proposedTripDraft,
      proposedModification
    }
  });
  if (input.userId) {
    await saveMessage({
      userId: input.userId,
      conversationId,
      role: "assistant",
      content: validated.response.message,
      agentName: handledBy,
      agentsInvolved: validated.agentsInvolved,
      intent,
      structuredData: validated.response,
      fallbackUsed
    });
    await recordAgentExecutions(executionLogs);
  }
  return validated;
}

// backend/controllers/aiController.ts
var chatSchema = z2.object({
  message: z2.string().trim().min(1).max(2e3),
  conversationId: z2.string().nullable().optional(),
  contextOverrides: z2.object({
    destination: z2.string().optional(),
    originCity: z2.string().optional(),
    durationDays: z2.number().int().min(1).max(21).optional(),
    travelers: z2.number().int().min(1).max(20).optional(),
    budgetLimit: z2.number().min(500).max(5e6).optional(),
    travelStyle: z2.enum(["budget", "balanced", "comfort"]).optional(),
    transportMode: z2.enum(["train", "bus", "flight"]).optional(),
    tripId: z2.string().optional(),
    pageContext: z2.string().optional()
  }).optional()
});
var planTripSchema = z2.object({
  destination: z2.string().trim().optional(),
  originCity: z2.string().trim().default("Bengaluru"),
  durationDays: z2.number().int().min(1).max(21).default(4),
  travelers: z2.number().int().min(1).max(20).default(2),
  budgetLimit: z2.number().min(1e3).max(5e6).default(2e4),
  travelStyle: z2.enum(["budget", "balanced", "comfort"]).default("balanced"),
  transportMode: z2.enum(["train", "bus", "flight"]).default("train"),
  preferences: z2.string().trim().optional()
});
var recommendSchema = z2.object({
  query: z2.string().trim().default("Suggest destinations"),
  budgetLimit: z2.number().min(1e3).max(5e6).default(15e3),
  durationDays: z2.number().int().min(1).max(21).default(3),
  travelers: z2.number().int().min(1).max(20).default(2),
  originCity: z2.string().trim().default("Bengaluru"),
  category: z2.string().trim().optional(),
  preferences: z2.array(z2.string()).optional()
});
var optimizeBudgetSchema = z2.object({
  destination: z2.string().trim().min(1),
  durationDays: z2.number().int().min(1).max(21).default(4),
  travelers: z2.number().int().min(1).max(20).default(2),
  originCity: z2.string().trim().default("Bengaluru"),
  travelStyle: z2.enum(["budget", "balanced", "comfort"]).default("balanced"),
  transportMode: z2.enum(["train", "bus", "flight"]).default("flight"),
  budgetLimit: z2.number().min(1e3).max(5e6).default(15e3),
  query: z2.string().trim().optional()
});
var generateItinerarySchema = z2.object({
  destination: z2.string().trim().min(1),
  durationDays: z2.number().int().min(1).max(14).default(3),
  travelers: z2.number().int().min(1).max(20).default(2),
  preferences: z2.array(z2.string()).optional(),
  budgetTier: z2.enum(["budget", "balanced", "comfort"]).default("balanced"),
  tripId: z2.string().optional(),
  targetDay: z2.number().int().min(1).max(14).optional(),
  modificationRequest: z2.string().trim().optional()
});
var researchSchema = z2.object({
  destination: z2.string().trim().min(1),
  query: z2.string().trim().optional()
});
var packingSchema = z2.object({
  destination: z2.string().trim().min(1),
  durationDays: z2.number().int().min(1).max(21).default(5),
  query: z2.string().trim().optional()
});
async function handleChat(req, res) {
  try {
    const body = req.body;
    const result = await orchestrateChatRequest({
      userId: req.user?.id,
      message: body.message,
      conversationId: body.conversationId ?? null,
      contextOverrides: body.contextOverrides
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "AI Orchestrator error."
    });
  }
}
async function handlePlanTrip(req, res) {
  try {
    const body = req.body;
    const syntheticPrompt = `Plan a ${body.durationDays}-day ${body.destination ? `${body.destination} ` : ""}trip from ${body.originCity} for ${body.travelers} traveler${body.travelers > 1 ? "s" : ""} under \u20B9${body.budgetLimit}${body.preferences ? ` focused on ${body.preferences}` : ""}.`;
    const result = await orchestrateChatRequest({
      userId: req.user?.id,
      message: syntheticPrompt,
      contextOverrides: {
        destination: body.destination,
        originCity: body.originCity,
        durationDays: body.durationDays,
        travelers: body.travelers,
        budgetLimit: body.budgetLimit,
        travelStyle: body.travelStyle,
        transportMode: body.transportMode
      }
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to plan trip."
    });
  }
}
async function handleRecommendDestinations(req, res) {
  try {
    const body = req.body;
    const agentRes = await runDestinationRecommendationAgent({
      userQuery: body.query,
      budgetLimit: body.budgetLimit,
      durationDays: body.durationDays,
      travelers: body.travelers,
      originCity: body.originCity,
      category: body.category,
      preferences: body.preferences,
      limit: 5
    });
    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: "DESTINATION_DISCOVERY",
        agentName: agentRes.agentName,
        inputSummary: `Budget \u20B9${body.budgetLimit}, ${body.durationDays}d, ${body.travelers} travelers`,
        executionStatus: agentRes.fallbackUsed ? "fallback" : "success",
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason
      }
    ]);
    res.json({
      success: true,
      intent: "DESTINATION_DISCOVERY",
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: false,
      response: {
        message: agentRes.data.explanation,
        recommendations: agentRes.data.recommendations,
        budgetCurrency: "INR"
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Destination recommendation failed."
    });
  }
}
async function handleOptimizeBudget(req, res) {
  try {
    const body = req.body;
    const agentRes = await runBudgetOptimizationAgent({
      userQuery: body.query || `Analyze and optimize ${body.durationDays}-day ${body.destination} trip under \u20B9${body.budgetLimit}`,
      destinationNameOrSlug: body.destination,
      durationDays: body.durationDays,
      travelers: body.travelers,
      originCity: body.originCity,
      travelStyle: body.travelStyle,
      transportMode: body.transportMode,
      budgetLimit: body.budgetLimit
    });
    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: "BUDGET_OPTIMIZATION",
        agentName: agentRes.agentName,
        inputSummary: `${body.destination}, \u20B9${body.budgetLimit}, ${body.durationDays}d`,
        executionStatus: agentRes.fallbackUsed ? "fallback" : "success",
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason
      }
    ]);
    res.json({
      success: true,
      intent: "BUDGET_OPTIMIZATION",
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: true,
      response: {
        message: agentRes.data.explanation,
        calculation: agentRes.data.calculation,
        budgetCurrency: "INR"
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Budget optimization failed."
    });
  }
}
async function handleGenerateItinerary(req, res) {
  try {
    const body = req.body;
    let existingItinerary;
    if (body.tripId && req.user?.id) {
      const trip = await getUserTripById(req.user.id, body.tripId);
      existingItinerary = trip?.itinerary;
    }
    const agentRes = await runItineraryPlanningAgent({
      destinationNameOrSlug: body.destination,
      durationDays: body.durationDays,
      travelers: body.travelers,
      preferences: body.preferences,
      budgetTier: body.budgetTier,
      existingItinerary,
      targetDay: body.targetDay,
      modificationRequest: body.modificationRequest
    });
    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: agentRes.data.isModification ? "ITINERARY_MODIFICATION" : "ITINERARY_GENERATION",
        agentName: agentRes.agentName,
        inputSummary: `${body.destination}, ${body.durationDays}d`,
        executionStatus: agentRes.fallbackUsed ? "fallback" : "success",
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason
      }
    ]);
    res.json({
      success: true,
      intent: agentRes.data.isModification ? "ITINERARY_MODIFICATION" : "ITINERARY_GENERATION",
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: true,
      response: {
        message: agentRes.data.explanation,
        destination: agentRes.data.destinationName,
        destinationSlug: agentRes.data.destinationSlug,
        duration: agentRes.data.durationDays,
        itinerary: agentRes.data.itinerary,
        totalSightseeingCost: agentRes.data.totalSightseeingCost,
        costDelta: agentRes.data.costDelta
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Itinerary generation failed."
    });
  }
}
async function handleResearchDestination(req, res) {
  try {
    const body = req.body;
    const agentRes = await runTravelResearchAgent({
      userQuery: body.query || `Tell me about ${body.destination}`,
      destinationNameOrSlug: body.destination
    });
    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: "DESTINATION_RESEARCH",
        agentName: agentRes.agentName,
        inputSummary: `Research ${body.destination}`,
        executionStatus: agentRes.fallbackUsed ? "fallback" : "success",
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason
      }
    ]);
    res.json({
      success: true,
      intent: "DESTINATION_RESEARCH",
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: false,
      response: {
        message: agentRes.data.explanation,
        research: agentRes.data
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Destination research failed."
    });
  }
}
async function handlePackingList(req, res) {
  try {
    const body = req.body;
    const agentRes = await runTravelSupportAgent({
      userQuery: body.query || `What should I pack for ${body.destination} for ${body.durationDays} days?`,
      destinationNameOrSlug: body.destination,
      durationDays: body.durationDays
    });
    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: "PACKING_AND_SUPPORT",
        agentName: agentRes.agentName,
        inputSummary: `Packing list ${body.destination}, ${body.durationDays}d`,
        executionStatus: agentRes.fallbackUsed ? "fallback" : "success",
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason
      }
    ]);
    res.json({
      success: true,
      intent: "PACKING_AND_SUPPORT",
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: false,
      response: {
        message: agentRes.data.explanation,
        destination: agentRes.data.destinationName,
        duration: agentRes.data.durationDays,
        packingChecklist: agentRes.data.packingChecklist,
        preDepartureTips: agentRes.data.preDepartureTips
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Packing checklist generation failed."
    });
  }
}
async function handleListConversations(req, res) {
  const conversations = await listUserConversations(req.user.id);
  res.json({ success: true, conversations });
}
async function handleGetConversation(req, res) {
  const data = await getConversationWithMessages(req.user.id, String(req.params.id || ""));
  if (!data) {
    res.status(404).json({ success: false, error: "Conversation not found or unauthorized." });
    return;
  }
  res.json({ success: true, ...data });
}
async function handleDeleteConversation(req, res) {
  const deleted = await deleteUserConversation(req.user.id, String(req.params.id || ""));
  if (!deleted) {
    res.status(404).json({ success: false, error: "Conversation not found or unauthorized." });
    return;
  }
  res.json({ success: true, deletedId: req.params.id });
}
async function handleListExecutions(req, res) {
  const convId = typeof req.query.conversationId === "string" ? req.query.conversationId : void 0;
  const executions = await getUserAgentExecutions(req.user.id, convId);
  res.json({ success: true, executions });
}
function handleGetProviderStatus(_req, res) {
  res.json({ success: true, ...getProviderStatus() });
}

// backend/middleware/authMiddleware.ts
import crypto from "crypto";
import jwt from "jsonwebtoken";
var FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString("hex");
function getJwtSecret() {
  return process.env.JWT_SECRET?.trim() || FALLBACK_JWT_SECRET;
}
function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      isDemo: Boolean(user.isDemo)
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return null;
  }
  return header.slice(7).trim() || null;
}
function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, error: "Authentication required. Please sign in." });
    return;
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded.sub || typeof decoded.sub !== "string") {
      res.status(401).json({ success: false, error: "Invalid authentication token." });
      return;
    }
    req.user = {
      id: decoded.sub,
      email: String(decoded.email || ""),
      name: String(decoded.name || "Traveler"),
      isDemo: Boolean(decoded.isDemo)
    };
    next();
  } catch {
    res.status(401).json({ success: false, error: "Session expired or invalid token." });
  }
}
function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.sub && typeof decoded.sub === "string") {
      req.user = {
        id: decoded.sub,
        email: String(decoded.email || ""),
        name: String(decoded.name || "Traveler"),
        isDemo: Boolean(decoded.isDemo)
      };
    }
  } catch {
  }
  next();
}

// backend/middleware/rateLimiter.ts
import { rateLimit } from "express-rate-limit";
var aiRateLimiter = rateLimit({
  windowMs: 60 * 1e3,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many AI requests in a short window. Please wait a moment and try again."
  }
});
var authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1e3,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many authentication attempts. Please try again later."
  }
});

// backend/routes/aiRoutes.ts
var router = Router();
router.get("/status", handleGetProviderStatus);
router.post("/chat", aiRateLimiter, optionalAuth, validateBody(chatSchema), handleChat);
router.post("/plan-trip", aiRateLimiter, optionalAuth, validateBody(planTripSchema), handlePlanTrip);
router.post(
  "/recommend-destinations",
  aiRateLimiter,
  optionalAuth,
  validateBody(recommendSchema),
  handleRecommendDestinations
);
router.post(
  "/optimize-budget",
  aiRateLimiter,
  optionalAuth,
  validateBody(optimizeBudgetSchema),
  handleOptimizeBudget
);
router.post(
  "/generate-itinerary",
  aiRateLimiter,
  optionalAuth,
  validateBody(generateItinerarySchema),
  handleGenerateItinerary
);
router.post(
  "/research-destination",
  aiRateLimiter,
  optionalAuth,
  validateBody(researchSchema),
  handleResearchDestination
);
router.post("/packing-list", aiRateLimiter, optionalAuth, validateBody(packingSchema), handlePackingList);
router.get("/conversations", requireAuth, handleListConversations);
router.get("/conversations/:id", requireAuth, handleGetConversation);
router.delete("/conversations/:id", requireAuth, handleDeleteConversation);
router.get("/executions", requireAuth, handleListExecutions);
var aiRoutes_default = router;

// backend/routes/authRoutes.ts
import { Router as Router2 } from "express";

// backend/controllers/authController.ts
import bcrypt from "bcryptjs";
import crypto2 from "crypto";
import { z as z3 } from "zod";

// backend/models/User.ts
import mongoose7, { Schema as Schema6 } from "mongoose";
var UserSchema = new Schema6(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    homeCity: { type: String, default: "Bengaluru", trim: true },
    travelPreferences: { type: [String], default: ["nature", "culture"] },
    isDemo: { type: Boolean, default: false }
  },
  { timestamps: true }
);
var User = mongoose7.models.User || mongoose7.model("User", UserSchema);

// backend/controllers/authController.ts
var registerSchema = z3.object({
  name: z3.string().trim().min(2).max(80),
  email: z3.string().trim().email().max(120),
  password: z3.string().min(6).max(100),
  homeCity: z3.string().trim().min(2).max(60).optional()
});
var loginSchema = z3.object({
  email: z3.string().trim().email().max(120),
  password: z3.string().min(1).max(100)
});
async function registerUser(req, res) {
  try {
    const { name, email, password, homeCity } = req.body;
    const normalizedEmail = email.toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ success: false, error: "An account with this email already exists." });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      homeCity: homeCity || "Bengaluru",
      isDemo: false
    });
    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      isDemo: false
    });
    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        homeCity: user.homeCity,
        isDemo: false
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Registration failed."
    });
  }
}
async function loginUser(req, res) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.isDemo) {
      res.status(401).json({ success: false, error: "Invalid email or password." });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: "Invalid email or password." });
      return;
    }
    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      isDemo: false
    });
    res.json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        homeCity: user.homeCity,
        isDemo: false
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Sign-in failed."
    });
  }
}
async function createDemoSession(_req, res) {
  try {
    const suffix = crypto2.randomBytes(4).toString("hex");
    const demoEmail = `guest-${suffix}@demo.tripwise.local`;
    const user = await User.create({
      name: "Guest Traveler",
      email: demoEmail,
      passwordHash: "!DEMO_NO_PASSWORD_LOGIN",
      homeCity: "Bengaluru",
      isDemo: true
    });
    await Trip.create({
      userId: user._id,
      title: "3-Day Ooty Hill Retreat",
      destinationSlug: "ooty",
      destinationName: "Ooty",
      originCity: "Bengaluru",
      durationDays: 3,
      travelers: 2,
      budgetLimit: 15e3,
      budgetCurrency: "INR",
      travelStyle: "balanced",
      transportMode: "train",
      expenses: {
        transport: 4450,
        accommodation: 4800,
        food: 3300,
        sightseeing: 1950,
        miscellaneous: 870,
        total: 15370
      },
      itinerary: [
        {
          day: 1,
          theme: "Arrival & Ooty Central Orientation",
          activities: [
            { timeSlot: "09:30 AM", title: "Arrival in Ooty & Check-in", zone: "Town Center", category: "logistics", estimatedCost: 0, notes: "Settle in and grab cardamom tea." },
            { timeSlot: "02:30 PM", title: "Government Botanical Garden", zone: "Ooty Central", category: "nature", estimatedCost: 300, notes: "55-acre terraced garden established in 1848." },
            { timeSlot: "05:30 PM", title: "Charing Cross Handmade Chocolate & Spice Bazaar", zone: "Ooty Central", category: "shopping", estimatedCost: 800, notes: "Local dark chocolates and eucalyptus oil." }
          ],
          meals: "South Indian breakfast \xB7 Cafe lunch \xB7 Hot Nilgiri thali dinner",
          restNote: "Keep afternoon relaxed after hill ascent.",
          estimatedDayCost: 1100
        },
        {
          day: 2,
          theme: "Coonoor Corridor Deep Exploration",
          activities: [
            { timeSlot: "09:00 AM", title: "Nilgiri Mountain Railway Toy Train Ride", zone: "Coonoor Corridor", category: "heritage", estimatedCost: 700, notes: "UNESCO rack-and-pinion train through 16 tunnels." },
            { timeSlot: "02:00 PM", title: "Highfield Tea Factory & Estate Tasting", zone: "Coonoor Corridor", category: "food", estimatedCost: 500, notes: "Orthodox Nilgiri tea processing walkthrough." },
            { timeSlot: "05:15 PM", title: "Doddabetta Peak & Ridge Trail", zone: "Ooty Central", category: "nature", estimatedCost: 240, notes: "Highest Nilgiri summit at 2,637m." }
          ],
          meals: "Estate breakfast \xB7 Coonoor heritage cafe lunch \xB7 Wood-fired dinner",
          restNote: "Midday tea break at Coonoor.",
          estimatedDayCost: 1440
        },
        {
          day: 3,
          theme: "Morning Highlights & Departure",
          activities: [
            { timeSlot: "09:30 AM", title: "Pykara Falls & Pine Forest Walk", zone: "Pykara West", category: "adventure", estimatedCost: 800, notes: "Quiet trail through tall pine groves." },
            { timeSlot: "04:30 PM", title: "Local Market Walk & Departure from Ooty", zone: "Town Center", category: "shopping", estimatedCost: 0, notes: "Pick up Nilgiri frost tea before departure." }
          ],
          meals: "Breakfast at stay \xB7 Highway lunch on return",
          restNote: "Allow buffer time for downhill ghat traffic.",
          estimatedDayCost: 800
        }
      ],
      packingList: [
        { category: "Documents & Essentials", item: "Government photo ID & booking PDFs", essential: true, packed: true },
        { category: "Mountain & Cold Layers", item: "Insulated fleece jacket & walking shoes", essential: true, packed: false },
        { category: "Weather Protection", item: "Compact folding umbrella", essential: true, packed: false }
      ],
      researchSummary: {
        bestTimeToVisit: "October to June",
        culturalNote: "Home to indigenous Toda and Badaga communities and Nilgiri frost-tea estates.",
        transportGuidance: "Book Toy Train tickets early; shared TNSTC buses connect Ooty and Coonoor.",
        precautions: ["Carry warm evening layers", "Avoid driving hairpin bends in heavy fog"]
      },
      status: "planned",
      aiGenerated: true
    });
    const token = signAuthToken({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      isDemo: true
    });
    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        homeCity: user.homeCity,
        isDemo: true
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Unable to start guest session."
    });
  }
}
async function getCurrentUser(req, res) {
  if (!req.user) {
    res.status(401).json({ success: false, error: "Not authenticated." });
    return;
  }
  const user = await User.findById(req.user.id).select("-passwordHash").lean();
  if (!user) {
    res.status(404).json({ success: false, error: "User not found." });
    return;
  }
  res.json({ success: true, user });
}

// backend/routes/authRoutes.ts
var router2 = Router2();
router2.post("/register", authRateLimiter, validateBody(registerSchema), registerUser);
router2.post("/login", authRateLimiter, validateBody(loginSchema), loginUser);
router2.post("/demo", authRateLimiter, createDemoSession);
router2.get("/me", requireAuth, getCurrentUser);
var authRoutes_default = router2;

// backend/routes/tripRoutes.ts
import { Router as Router3 } from "express";

// backend/controllers/tripController.ts
import { Types as Types7 } from "mongoose";
import { z as z4 } from "zod";
var saveTripSchema = z4.object({
  title: z4.string().trim().min(2).max(140),
  destinationSlug: z4.string().trim().min(1).max(80),
  destinationName: z4.string().trim().min(1).max(80),
  originCity: z4.string().trim().min(1).max(80).default("Bengaluru"),
  durationDays: z4.number().int().min(1).max(21),
  travelers: z4.number().int().min(1).max(20),
  budgetLimit: z4.number().min(1e3).max(5e6),
  budgetCurrency: z4.string().default("INR"),
  travelStyle: z4.enum(["budget", "balanced", "comfort"]).default("balanced"),
  transportMode: z4.enum(["train", "bus", "flight"]).default("train"),
  expenses: z4.object({
    transport: z4.number().nonnegative(),
    accommodation: z4.number().nonnegative(),
    food: z4.number().nonnegative(),
    sightseeing: z4.number().nonnegative(),
    miscellaneous: z4.number().nonnegative(),
    total: z4.number().nonnegative()
  }),
  itinerary: z4.array(z4.any()).default([]),
  packingList: z4.array(z4.any()).default([]),
  researchSummary: z4.any().optional(),
  status: z4.enum(["draft", "planned", "completed"]).default("planned"),
  aiGenerated: z4.boolean().default(true),
  confirmedByUser: z4.boolean().refine((v) => v === true, {
    message: "User confirmation is required before saving a trip."
  })
});
var updateTripSchema = z4.object({
  title: z4.string().trim().min(2).max(140).optional(),
  budgetLimit: z4.number().min(1e3).max(5e6).optional(),
  travelStyle: z4.enum(["budget", "balanced", "comfort"]).optional(),
  transportMode: z4.enum(["train", "bus", "flight"]).optional(),
  expenses: z4.object({
    transport: z4.number().nonnegative(),
    accommodation: z4.number().nonnegative(),
    food: z4.number().nonnegative(),
    sightseeing: z4.number().nonnegative(),
    miscellaneous: z4.number().nonnegative(),
    total: z4.number().nonnegative()
  }).optional(),
  itinerary: z4.array(z4.any()).optional(),
  packingList: z4.array(z4.any()).optional(),
  status: z4.enum(["draft", "planned", "completed"]).optional(),
  confirmedByUser: z4.boolean().refine((v) => v === true, {
    message: "Explicit user confirmation is required to modify a saved trip."
  })
});
async function listDestinations(req, res) {
  try {
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const region = typeof req.query.region === "string" ? req.query.region.trim() : "";
    const search = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const filter = {};
    if (category && category !== "all") {
      filter.category = category.toLowerCase();
    }
    if (region && region !== "all") {
      filter.region = new RegExp(`^${region.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    }
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: new RegExp(safeSearch, "i") },
        { state: new RegExp(safeSearch, "i") },
        { tagline: new RegExp(safeSearch, "i") }
      ];
    }
    const destinations = await Destination.find(filter).sort({ popularityScore: -1 }).lean();
    res.json({ success: true, destinations });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to fetch destinations."
    });
  }
}
async function getDestinationBySlug(req, res) {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
    const destination = await Destination.findOne({ slug }).lean();
    if (!destination) {
      res.status(404).json({ success: false, error: "Destination not found." });
      return;
    }
    res.json({ success: true, destination });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to load destination."
    });
  }
}
async function listUserTrips(req, res) {
  try {
    const trips = await Trip.find({ userId: new Types7.ObjectId(req.user.id) }).sort({ updatedAt: -1 }).lean();
    res.json({ success: true, trips });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to load trips."
    });
  }
}
async function getTripById(req, res) {
  try {
    const tripId = String(req.params.id || "");
    if (!Types7.ObjectId.isValid(tripId)) {
      res.status(400).json({ success: false, error: "Invalid trip identifier." });
      return;
    }
    const trip = await Trip.findOne({
      _id: new Types7.ObjectId(tripId),
      userId: new Types7.ObjectId(req.user.id)
    }).lean();
    if (!trip) {
      res.status(404).json({ success: false, error: "Trip not found or unauthorized." });
      return;
    }
    res.json({ success: true, trip });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to load trip."
    });
  }
}
async function createTrip(req, res) {
  try {
    const body = req.body;
    const { confirmedByUser: _confirmed, ...tripData } = body;
    const trip = await Trip.create({
      ...tripData,
      userId: new Types7.ObjectId(req.user.id)
    });
    res.status(201).json({ success: true, trip });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to save trip."
    });
  }
}
async function updateTrip(req, res) {
  try {
    const tripId = String(req.params.id || "");
    if (!Types7.ObjectId.isValid(tripId)) {
      res.status(400).json({ success: false, error: "Invalid trip identifier." });
      return;
    }
    const body = req.body;
    const { confirmedByUser: _confirmed, ...updates } = body;
    const updated = await Trip.findOneAndUpdate(
      { _id: new Types7.ObjectId(tripId), userId: new Types7.ObjectId(req.user.id) },
      { $set: updates },
      { new: true }
    );
    if (!updated) {
      res.status(404).json({ success: false, error: "Trip not found or unauthorized." });
      return;
    }
    res.json({ success: true, trip: updated });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to update trip."
    });
  }
}
async function deleteTrip(req, res) {
  try {
    const tripId = String(req.params.id || "");
    if (!Types7.ObjectId.isValid(tripId)) {
      res.status(400).json({ success: false, error: "Invalid trip identifier." });
      return;
    }
    const deleted = await Trip.findOneAndDelete({
      _id: new Types7.ObjectId(tripId),
      userId: new Types7.ObjectId(req.user.id)
    });
    if (!deleted) {
      res.status(404).json({ success: false, error: "Trip not found or unauthorized." });
      return;
    }
    res.json({ success: true, deletedId: tripId });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete trip."
    });
  }
}

// backend/routes/tripRoutes.ts
var router3 = Router3();
router3.get("/destinations", listDestinations);
router3.get("/destinations/:slug", getDestinationBySlug);
router3.get("/trips", requireAuth, listUserTrips);
router3.post("/trips", requireAuth, validateBody(saveTripSchema), createTrip);
router3.get("/trips/:id", requireAuth, getTripById);
router3.patch("/trips/:id", requireAuth, validateBody(updateTripSchema), updateTrip);
router3.delete("/trips/:id", requireAuth, deleteTrip);
var tripRoutes_default = router3;

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
async function createApp() {
  await connectDatabase();
  await ensureDestinationsSeeded();
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  app.use(sanitizeNoSqlInput);
  app.get("/api/health", (_req, res) => {
    res.json({
      success: true,
      service: "TripWise MERN Multi-Agent Backend",
      database: getDatabaseStatus(),
      ai: getProviderStatus(),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.use("/api/auth", authRoutes_default);
  app.use("/api", tripRoutes_default);
  app.use("/api/ai", aiRoutes_default);
  app.use(
    (err, _req, res, _next) => {
      const message = err instanceof Error ? err.message : "Internal server error";
      res.status(400).json({ success: false, error: message });
    }
  );
  return app;
}
async function startServer() {
  const app = await createApp();
  const port = Number(process.env.PORT || 3e3);
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }
  app.listen(port, "0.0.0.0", () => {
    console.log(`TripWise server running at http://localhost:${port}`);
  });
}
var isDirectExecution = process.argv[1] && (process.argv[1].endsWith("server.ts") || process.argv[1].endsWith("server.js"));
if (isDirectExecution) {
  startServer().catch((err) => {
    console.error("Failed to start TripWise server:", err);
    process.exit(1);
  });
}
export {
  createApp
};
