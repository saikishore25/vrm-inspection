const jwt= require('jsonwebtoken')

module.exports= function(req,res,next)
{
    try {
        let token = req.header('x-token');
        if (!token) {
            return res.json('no token present');
        }
        
        let decoder = jwt.verify(token, 'EternalRobotics');
        req.user = decoder.user;
        next();
    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            console.log('Token has expired');
            return res.status(401).json('Token has expired');
        } else {
            console.error('Invalid token:', err.message);
            return res.status(401).json('Invalid token');
        }
    }
}