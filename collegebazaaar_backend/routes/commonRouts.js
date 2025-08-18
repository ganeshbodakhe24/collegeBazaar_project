import express from "express";
import multer from "multer";
import { v2 as cloudinary } from 'cloudinary'
import pool from "../config/db_connect.js";
import { authMiddleware } from "../middlewares/authuser.js";
import { getCategory, getEnquiryTime,fetchHomepageSearchResults } from "../controllers/commonController.js";

import dotenv from "dotenv"
dotenv.config();
const upload = multer({ dest: "uploads/" });

const router = express.Router();

router.get("/getCategory",getCategory);
router.get("/getEnquiryTime",getEnquiryTime);
router.get("/fetchHomepageSearchResults",fetchHomepageSearchResults);


export default router;
