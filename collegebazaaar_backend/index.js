import express from "express";
import cors from "cors";
import pool from "./config/db_connect.js"
import userRoutes from "./routes/userRoutes.js"
import commonRouts from "./routes/commonRouts.js"
import { v2 as cloudinary } from 'cloudinary'
import bodyParser from "body-parser";



import dotenv from "dotenv"
dotenv.config();

const PORT=process.env.PORT || 5000;
 
const app = express();
app.use(cors());
app.use(express.json());
app.use(bodyParser.json());



cloudinary.config({ 
  cloud_name: process.env.CLOUD_NAME, 
  api_key: process.env.API_KEY, 
  api_secret: process.env.API_SECRET
});


app.use("/user",userRoutes);
app.use("/",commonRouts);

 
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
