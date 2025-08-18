import pg from "pg";
import dotenv from "dotenv";

dotenv.config();


const {Pool}=pg;

const pool=new Pool({
    connectionString:process.env.DB_URL,

});

pool.on("connect",()=>{
    console.log("connected")
});


export default pool;