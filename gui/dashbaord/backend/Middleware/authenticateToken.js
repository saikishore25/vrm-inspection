const jwt = require("jsonwebtoken");

const authenticateToken = (req, res, next)=>{

    try{
        const token = req.header("x-token");
        console.log("Token received in middleware:", token);

        if(!token){

            return res.status(401).json("Authentication Token missing");
        }

        const decodedPayload = jwt.verify(token, "EternalRobotics");

        req.user = decodedPayload.user;

        next();
    } 

    catch(error){

        if(error instanceof jwt.TokenExpiredError){

            console.log("Token has expired");
            return res.status(401).json("Token expired");
        }

        console.error("Invalid token:", error.message);
        return res.status(401).json("Invalid token");
    }
};


module.exports = authenticateToken;