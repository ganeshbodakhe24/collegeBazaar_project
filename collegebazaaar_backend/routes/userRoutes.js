import express from "express";
import multer from "multer";
import { v2 as cloudinary } from 'cloudinary'
import pool from "../config/db_connect.js";
import { registerUser, LoginUser, getUserProfile, getProductsList,getProductsListDetail,searchProducts,addProduct,editProfile,updateProfilePhoto,searchProductsForBuy} from "../controllers/userController.js";
import { authMiddleware } from "../middlewares/authuser.js";

import dotenv from "dotenv"
dotenv.config();
const upload = multer({ dest: "uploads/" });



//image upload to cloud
cloudinary.config({ 
  cloud_name: process.env.CLOUD_NAME, 
  api_key: process.env.API_KEY, 
  api_secret: process.env.API_SECRET
});



const router = express.Router();

router.get("/", async (req, resp) => {
    try {
        const result = await pool.query("select * from users");
        resp.json(result.rows);
    } catch (error) {
        console.log(error)
        resp.status(500).json({ error: "server error" })
    }

});
router.post("/register", registerUser);

router.post("/login", LoginUser);


router.get("/profile", authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    try {
        const profile = await getUserProfile(userId);
        if (!profile) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json(profile);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});



router.get("/productsList", authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;

    try {
        const {products,totalCount} = await getProductsList(userId,page);
        if (!products) {
            return res.status(404).json({ message: "No product found!!!" });
        }
        res.json({products,totalCount});
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});



router.get("/productsListDetail", authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;

    try {
        const {productList,totalCount} = await getProductsListDetail(userId,page);
       if (!productList || productList.length === 0) {
            return res.status(404).json({ message: "No product found!!!" });
        }
        res.json({productList,totalCount});
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});


router.get("/searchProductsForBuy",authMiddleware, async (req, res) => {
    const search = req.query.q || ""; // search keyword
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;

    try {
        const { products, totalCount } = await searchProductsForBuy(search, page,userId);

        if (!products || products.length === 0) {
            return res.status(404).json({ message: "No products found" });
        }

        res.json({
            products,
            totalCount
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

router.get("/searchProducts",authMiddleware, async (req, res) => {
    const search = req.query.q || ""; // search keyword
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;

    try {
        const { products, totalCount } = await searchProducts(search, page,userId);

        if (!products || products.length === 0) {
            return res.status(404).json({ message: "No products found" });
        }

        res.json({
            products,
            totalCount
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

router.post("/addProduct",upload.array("images", 2),authMiddleware,addProduct);


router.post("/editProfile",upload.none(),authMiddleware,editProfile)
router.post("/updateProfilePhoto", upload.single("image"), authMiddleware, updateProfilePhoto);

export default router;
