import pool from "../config/db_connect.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { v2 as cloudinary } from 'cloudinary'


dotenv.config();


//image upload to cloud
cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET
});


//convert an lower case string to first char upper then small char 
function capitalizeWords(str) {
    if (typeof str !== "string") return str;
    return str
        .split(" ")
        .filter(word => word.length > 0) // remove extra spaces
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ");
}



//for pagination limit how much result will get change before an deployment
const limit = 2;

export const registerUser = async (req, res) => {
    try {
        let { email, password } = req.body;    // Validation
        email = email.toLowerCase();

        //is email and pass present
        if (!email || !password) {
            return res.status(400).json({ error: "Email and password required" });
        }
        //email validity
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: "Invalid email format" });
        }

        //password validity
        const passwordRegex = /^(?=.*[0-9])(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({
                error: "Password must be at least 8 characters, include a number & special char"
            });
        }

        // Check if email exists
        const checkEmail = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (checkEmail.rows.length > 0) {
            return res.status(409).json({ error: "Email already exists" });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        const result = await pool.query(
            "INSERT INTO users (email, password) VALUES ($1, $2) RETURNING email, password",
            [email, hashedPassword]
        );

        ///insert data and send message 
        let user = result.rows[0];
        delete user.password;
        res.status(201).json({
            message: "User registered successfully",
            user: user
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message || "Server error" });
    }
};



export const LoginUser = async (req, res) => {
    const { email, password } = req.body;


    // Validation
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password required" });
    }
    // Find user by email
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = result.rows[0];

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: "3h" }
    );

    res.json({ token });
}




export const getUserProfile = async (userId) => {
    const query = `
    SELECT *
    FROM user_profiles
    WHERE id = $1
  `;

    const result = await pool.query(query, [userId]);

    return result.rows[0];  // Return the user profile object or undefined if not found
};

export const getProductsList = async (userId, page = 1) => {
    //limit inherit global //per page item limit
    const offset = (page - 1) * limit;
    const query = `
   SELECT 
    p.product_added_date,
    p.product_name,
    c.category AS category_name,
    p.price_per_piece,
    p.address,
    p.phone_no,
    p.image_1,
    p.quantity,
    p.product_verified
FROM products p
LEFT JOIN categories c ON p.category = c.category_id
WHERE p.product_added_by =$1 ORDER BY p.product_added_date DESC LIMIT $2 OFFSET $3
  `;

    const countQuery = `SELECT COUNT(*) AS total FROM products_detail_info WHERE product_added_by = $1`;
    const countResult = await pool.query(countQuery, [userId]);
    const totalCount = parseInt(countResult.rows[0].total, 10);

    const result = await pool.query(query, [userId, limit, offset]);
    return {
        products: result.rows,
        totalCount
    }
};


export const getProductsListDetail = async (userId, page = 1) => {
    //limit inherit global
    const offeset = (page - 1) * limit;
    const query = `
  SELECT * from products_detail_info WHERE product_added_by = $1
  ORDER BY quantity_remain DESC LIMIT $2 OFFSET $3
  `;
    const countQuery = `SELECT COUNT(*) AS total FROM products_detail_info WHERE product_added_by = $1`;
    const countResult = await pool.query(countQuery, [userId]);
    const totalCount = parseInt(countResult.rows[0].total, 10);

    const result = await pool.query(query, [userId, limit, offeset]);
    return {
        productList: result.rows,
        totalCount
    }
};


export const searchProductsForBuy = async (search, page = 1, userId) => {
    //limit inherit global
    const offset = (page - 1) * limit;

    //get college of user then only show product if user from that college 
    const getCollege = `
      SELECT college
      FROM users
      WHERE id = $1
    `;

    const result1 = await pool.query(getCollege, [userId]);
    // Directly return college assuming the user exists

    const college = result1.rows[0].college
    console.log("college", college);


    const query = `
  SELECT *
  FROM products_detail_info
  WHERE (product_name ILIKE $1
         OR description ILIKE $1
         OR category ILIKE $1
         OR address ILIKE $1)
    AND product_added_by != $4
    AND college=$5
   AND product_verified=true 
  ORDER BY product_added_date DESC
  LIMIT $2 OFFSET $3
`;

    const countQuery = `
  SELECT COUNT(*) AS total
  FROM products_detail_info
  WHERE (product_name ILIKE $1
         OR description ILIKE $1
         OR category ILIKE $1
         OR address ILIKE $1)
    AND product_added_by != $2
   AND college=$3
    AND product_verified=true; 

`;


    const countResult = await pool.query(countQuery, [`%${search}%`, userId,college]);
    const totalCount = parseInt(countResult.rows[0].total, 10);

    const result = await pool.query(query, [`%${search}%`, limit, offset, userId,college]);

    return {
        products: result.rows,
        totalCount
    };
};


// new search product by userid prese

export const searchProducts = async (search, page = 1, userId) => {
    const offset = (page - 1) * limit;

    const query = `
    SELECT *
    FROM products_detail_info
    WHERE product_added_by = $4
      AND (
          product_name ILIKE $1
          OR description ILIKE $1
          OR category ILIKE $1
          OR address ILIKE $1
      )
    ORDER BY product_added_date DESC
    LIMIT $2 OFFSET $3
    `;

    const countQuery = `
    SELECT COUNT(*) AS total
    FROM products_detail_info
    WHERE product_added_by = $2
      AND (
          product_name ILIKE $1
          OR description ILIKE $1
          OR category ILIKE $1
          OR address ILIKE $1
      )
    `;

    const countResult = await pool.query(countQuery, [`%${search}%`, userId]);
    const totalCount = parseInt(countResult.rows[0].total, 10);

    const result = await pool.query(query, [`%${search}%`, limit, offset, userId]);

    return {
        products: result.rows,
        totalCount
    };
};



export const addProduct = async (req, resp) => {

    try {

        let { product_name, description, quantity, category, price_per_piece, address, phone_no, enquiry_time } = req.body;
        console.log(req.body);
        //convert to capitalize word
        product_name = capitalizeWords(product_name);
        description = capitalizeWords(description);
        address = capitalizeWords(address);

        const product_added_by = req.user.userId;

        let imageFiles = req.files; // array from multer

        // Validation - check all fields
        if (!product_name || !description || !quantity || !category || !price_per_piece ||
            !address || !phone_no || !enquiry_time) {
            return resp.status(400).json({ message: 'All fields are required' });
        }

        // Validation - check images
        if (!imageFiles || imageFiles.length === 0) {
            return resp.status(400).json({ message: 'At least one image is required' });
        }
        if (imageFiles.length > 2) {
            return resp.status(400).json({ message: 'Maximum 2 images allowed' });
        }

        // Upload images to Cloudinary
        const uploadedImages = await Promise.all(
            imageFiles.map(async (file) => {
                const result = await cloudinary.uploader.upload(file.path, { folder: 'products' });
                return result.secure_url;
            })
        );
        console.log(uploadedImages)
        const image_1 = uploadedImages[0] || null;
        const image_2 = uploadedImages[1] || null;
        // Insert into DB
        const query = `
  INSERT INTO products (
    product_name, description, quantity, category, price_per_piece, address, phone_no, 
    product_added_by, image_1, image_2, enquiry_time
  )
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  RETURNING *;
`;

        const values = [
            product_name,
            description,
            quantity,
            category,
            price_per_piece,
            address,
            phone_no,
            product_added_by,
            image_1,
            image_2,
            enquiry_time
        ];
        const result = await pool.query(query, values);

        resp.status(201).json({
            message: 'Product added successfully',
            product: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        resp.status(500).json({ message: 'Error adding product', error: error.message });
    }
};


export const editProfile = async (req, resp) => {
    console.log(req.headers['content-type']);
    console.log(req.body);

    try {
        let {
            roll_no,
            first_name,
            middle_name,
            last_name,
            phone_no,
            education_type,
            stream,
            address,
            college,
            gender,
            year_of_study
        } = req.body;
        //capitalize first letter
        first_name = capitalizeWords(first_name);
        middle_name = capitalizeWords(middle_name);
        last_name = capitalizeWords(last_name);
        address = capitalizeWords(address);
        gender = capitalizeWords(gender);
        // Assuming you get `user_id` from req.user or req.params
        const userId = req.user.userId;
        console.log(userId)
        // Update query
        const query = `
            UPDATE users
            SET roll_no = $1,
                first_name = $2,
                middle_name = $3,
                last_name = $4,
                phone_no = $5,
                education_type = $6,
                stream = $7,
                address = $8,
                college = $9,
                gender = $10,
                year_of_study = $11
            WHERE id = $12
            RETURNING *;
        `;

        const values = [
            roll_no,
            first_name,
            middle_name,
            last_name,
            phone_no,
            education_type,
            stream,
            address,
            college,
            gender,
            year_of_study,
            userId
        ];

        const result = await pool.query(query, values);

        if (result.rowCount === 0) {
            return resp.status(404).json({ message: "User not found" });
        }
        let user = result.rows[0];
        delete user.password;

        resp.status(200).json({
            message: "Profile updated successfully",
            user: user
        });

    } catch (error) {
        console.error(error);
        resp.status(500).json({ message: "Server error" });
    }
};

export const updateProfilePhoto = async (req, resp) => {
    try {
        const imageFile = req.file; // Single file from multer
        const userId = req.user.userId;

        // Validation - check image
        if (!imageFile) {
            return resp.status(400).json({ message: 'Provide Image' });
        }

        // Upload image to Cloudinary
        const result = await cloudinary.uploader.upload(imageFile.path, {
            folder: 'userProfile'
        });

        // Update DB with uploaded image URL
        const query = `UPDATE users SET profile_photo = $1 WHERE id = $2 RETURNING *;`;
        const dbResult = await pool.query(query, [result.secure_url, userId]);

        resp.status(200).json({
            message: "Profile updated successfully",
            profile_photo: dbResult.rows[0].profile_photo
        });

    } catch (error) {
        console.error(error);
        resp.status(500).json({ message: "Server error" });
    }
};

