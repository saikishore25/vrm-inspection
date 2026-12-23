const express= require('express')
const path = require("path");
const http = require("http")
require("dotenv").config();
const cors=require('cors')
const jwt= require('jsonwebtoken')
const {tableQueries} = require('./DatabaseAutoCreation/databaseTables');
const { scheduleBackup } = require('./utils/backupServices');
const { pool } = require('./configs/dbConfig');
const { sendDailyProductionReport } = require('./scripts/dailyProductionReport');
const { verifyMailConnection } = require('./configs/nodemailerConfig');
const { initializeSocket } = require('./configs/socketConfig');
const { initializeROS } = require('./configs/rosClient');

const app= express()
const PORT = process.env.SERVER_PORT;
const server = http.createServer(app);
const io = initializeSocket(server);
initializeROS(io);

app.use(cors({origin:"*"}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use('/api/users', require('./Routes/userRoute'));
app.use('/api/home', require('./Routes/homeRoute'));
app.use('/api/reports',require('./Routes/reportsRoute'));
app.use('/api/analytics',require('./Routes/analyticsRoute')); 
app.use('/api/features',require('./Routes/featuresRoute'));
app.use('/api/config',require('./Routes/configRoute'));
app.use('/api/inspection',require('./Routes/inspectionRoute'));
app.use('/api/mastercopy',require('./Routes/mastercopyRoute'));
app.use('/api/search', require('./Routes/searchRoute'));
app.use('/api/hmi', require('./Routes/hmiRoute'));

app.use((err, req, res, next) => {
    console.error(`Error: ${err.message}`);
    console.error(err.stack);

    res.status(err.status || 500).json({
        status: 'error',
        message: err.message || 'Internal Server Error',
        stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    });
});


async function initDatabase() {

    try{
        for (const [tableName, createQuery] of Object.entries(tableQueries)) {
            console.log(`Checking table: ${tableName}`);
            await pool.query(createQuery);
            console.log(`Table ${tableName} exists or has been created.`);
        }
    } 
    catch (error) {
        console.error(`Error initializing tables: ${error.message}`);
    }
}


initDatabase().catch((error) => console.error(`Connection error: ${error.message}`));

const conditionalStatic = (req, res, next) => {
    
    try{

        let token = req.params.jwt_token;
        console.log("Image Token: ", token);
        let view = req.params.view
        let date = req.params.date
        let inspection_id = req.params.inspection_id

        if(!token){

            return res.json('No token present');
        }
        let decoder = jwt.verify(token, 'EternalRobotics');

        if(decoder.user){

            const temp= `${process.env.IMAGE_INSPECTION_DIR}/${date}/${view}/${inspection_id}.jpg`;     
            console.log("Image Path: ", temp);
            express.static(temp)(req, res, next);
        } 
        
        else{

            res.json("You don't have access to the image.");
        }
    } 

    catch (err){

        res.json("You don't have access to the image.");
    }
};

app.use('/images/:jwt_token/:view/:date/:inspection_id', conditionalStatic);

const fetchRealImage = (req, res, next) => {

    try {
        let token = req.params.jwt_token;
        let part_id = req.params.part_id
        let view = req.params.view;

        if(!token){

            return res.json('No token present');
        }
        let decoder = jwt.verify(token, 'EternalRobotics');

        if(decoder){

            const temp= `${process.env.PART_REF_FOLDER_PATH}/${view}/${part_id}.png`;
            express.static(temp)(req, res, next);
            
        } 
        
        else {
        
            res.json("You don't have access to the image.");
        }
    } 
    
    catch (err) {
        res.json("You don't have access to the image.");
    }
};

app.use('/real_image/:jwt_token/:part_id/:view', fetchRealImage);


const conditionalStatic1 = (req, res, next) => {
    try {
        const path = decodeURIComponent(req?.params?.img);
        
        // console.log(req?.params?.img,"img path");

        return res.sendFile(path,(err)=>{
            if(err){
                console.log(err);
            
            }
        });
        

    } 
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "You don't have access to the image." });
    }
};


app.use("/api/inspectionimage/:img", conditionalStatic1);

// sendDailyProductionReport();
// verifyMailConnection();

app.get("/",(req,res) => {

    try{

        return res.redirect("/login")
    } 

    catch(err){

        return res.status(500).json("API is not Working")
    }
})

// scheduleBackup();

const FRONTEND_BUILD_FOLDER = path.join(__dirname, "../frontend/build");
app.use(express.static(FRONTEND_BUILD_FOLDER));

app.get("*", (req, res) => {

    res.sendFile(path.join(FRONTEND_BUILD_FOLDER, "index.html"));
});

server.listen(PORT,()=>{

    console.log(`Server Running on Port ${PORT}`)
})
