const  {Server} = require("socket.io")

let io;

let currentRecipe = {
    variant_id: null,
    user: null
};

const initializeSocket = (httpServer) => {

    io = new Server(httpServer, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    });

    io.on("connection", (socket) => {

        console.log("Client Connected:", socket.id);

        socket.on("recipe_loaded", (data) => {

            console.log("Recipe Loaded:", data);

            currentRecipe.variant_id = data.variant_id;
            currentRecipe.user = data.user;
        });

        socket.on("disconnect", () => {

            console.log("Client Disconnected:", socket.id);
        });
    });

    return io;
};

const getIO = () => io;

module.exports = {
    currentRecipe, 
    initializeSocket,
    getIO,
}