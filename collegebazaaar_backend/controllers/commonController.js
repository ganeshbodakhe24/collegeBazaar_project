import pool from "../config/db_connect.js";

const limit =2;
export const getEnquiryTime = async (req, resp) => {
  try {
    const result = await pool.query('SELECT * FROM enquiry_time ORDER BY enquiry_id ASC;');
    resp.status(200).json(result.rows);  // send all rows as JSON
  } catch (err) {
    console.error(err);
    resp.status(500).json({ error: 'Database query failed' });
  }
};

export const getCategory= async(req,resp)=>{
 try {
    const result = await pool.query('SELECT * FROM categories ORDER BY category_id ASC');
    resp.status(200).json(result.rows);  // send all rows as JSON
  } catch (err) {
    console.error(err);
    resp.status(500).json({ error: 'Database query failed' });
  }
}

export const fetchHomepageSearchResults = async (req, res) => {
  try {
    const search = req.query.q || '';         // from ?q=python
    const page = parseInt(req.query.page, 10) || 1;
    const limit = 4;
    const offset = (page - 1) * limit;

    const query = `
      SELECT *
      FROM products_detail_info
      WHERE (product_name ILIKE $1
         OR description ILIKE $1
         OR category ILIKE $1
         OR address ILIKE $1)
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
        AND product_verified=true;
    `;

    const countResult = await pool.query(countQuery, [`%${search}%`]);
    const totalCount = parseInt(countResult.rows[0].total, 10);

    const result = await pool.query(query, [`%${search}%`, limit, offset]);

    res.json({
      products: result.rows,
      totalCount
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};
