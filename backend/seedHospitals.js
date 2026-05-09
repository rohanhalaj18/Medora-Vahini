const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const Hospital = require("./models/Hospital");

const belagaviHospitals = [
  {
    name: "KLE Dr. Prabhakar Kore Hospital",
    latitude: 15.8821,
    longitude: 74.5244,
    specialties: ["Multi-Specialty", "Cardiology", "Neurology", "Emergency"],
    contact: "Nehru Nagar, Belagavi, Karnataka 590010",
  },
  {
    name: "Lakeview Goaves Hospital",
    latitude: 15.8398,
    longitude: 74.5126,
    specialties: ["General Medicine", "Pediatrics", "Orthopedics"],
    contact: "Goaves, Belagavi, Karnataka",
  },
  {
    name: "Venugram Hospital",
    latitude: 15.8524,
    longitude: 74.5101,
    specialties: ["General Surgery", "Gynecology", "Family Medicine"],
    contact: "Tilakwadi, Belagavi, Karnataka",
  },
  {
    name: "Belagavi Institute of Medical Sciences (BIMS)",
    latitude: 15.8715,
    longitude: 74.5205,
    specialties: ["Trauma Care", "Internal Medicine", "Government"],
    contact: "District Hospital Campus, Belagavi",
  },
  {
    name: "Dr. Ravi Patil Health Care",
    latitude: 15.8617,
    longitude: 74.5020,
    specialties: ["Skin", "ENT", "General Practice"],
    contact: "Camp, Belagavi, Karnataka",
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // Remove all old test hospitals to ensure a clean slate
    await Hospital.deleteMany({});
    console.log("Cleared all existing test hospitals from DB");

    const inserted = await Hospital.insertMany(belagaviHospitals);
    console.log(`✅ Inserted ${inserted.length} Belagavi hospitals:`);
    inserted.forEach(h => console.log(`  - ${h.name} (${h.latitude}, ${h.longitude})`));
  } catch (err) {
    console.error("Seed error:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("Done.");
  }
}

seed();
