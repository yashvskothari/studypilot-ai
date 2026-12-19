import mongoose from "mongoose";

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Create backend/.env (copy .env.example) and paste your connection string.");
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Atlas connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    console.error("Tip: in Atlas open Network Access and allow your IP (or 0.0.0.0/0 for testing), and check the password in the connection string.");
    process.exit(1);
  }
};

export default connectDB;
