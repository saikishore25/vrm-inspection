module.exports = function errorHandling(err, req, res, next){
    console.error(`Error: ${err.message}`);
    console.error(err.stack);

    res.status(err.status || 500).json({
        status: 'error',
        message: err.message || 'Internal Server Error',
        stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    });
}