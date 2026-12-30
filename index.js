require("dotenv").config();

const express = require("express");
const { MongoClient, ServerApiVersion } = require("mongodb");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    },
});

const run = async () => {
    try {
        await client.connect();
        await client.db("admin").command({ ping: 1 });

        const db = client.db("resell-hub");

        // Database collections
        const usersCollection = db.collection("user");
        const productsCollection = db.collection("products");
        const ordersCollection = db.collection("orders");
        const reviewsCollection = db.collection("reviews");
        const paymentsCollection = db.collection("payments");
        const wishlistCollection = db.collection("wishlist");

        // Home route
        app.get("/", (req, res) => {
            res.send("This is the server of resell-hub");
        });

        // Get all users
        app.get("/users", async (req, res) => {
            try {
                const result = await usersCollection.find().toArray();
                res.send(result);
            } catch (error) {
                res.status(500).send({ message: "Failed to fetch users" });
            }
        });

        // Get all products
        app.get("/products", async (req, res) => {
            try {
                const result = await productsCollection.find().toArray();
                res.send(result);
            } catch (error) {
                res.status(500).send({ message: "Failed to fetch products" });
            }
        });

        // Get all orders
        app.get("/orders", async (req, res) => {
            try {
                const result = await ordersCollection.find().toArray();
                res.send(result);
            } catch (error) {
                res.status(500).send({ message: "Failed to fetch orders" });
            }
        });

        // Get all reviews
        app.get("/reviews", async (req, res) => {
            try {
                const result = await reviewsCollection.find().toArray();
                res.send(result);
            } catch (error) {
                res.status(500).send({ message: "Failed to fetch reviews" });
            }
        });

        // Get all payments
        app.get("/payments", async (req, res) => {
            try {
                const result = await paymentsCollection.find().toArray();
                res.send(result);
            } catch (error) {
                res.status(500).send({ message: "Failed to fetch payments" });
            }
        });

        // Get user's wishlist
        app.get("/wishlist", async (req, res) => {
            try {
                const { userId } = req.query;

                if (!userId) {
                    return res.status(400).send({ message: "User ID is required" });
                }

                const result = await wishlistCollection
                    .find({ userId })
                    .toArray();

                res.send(result);
            } catch (error) {
                res.status(500).send({ message: "Failed to fetch wishlist" });
            }
        });

        // Add product to wishlist
        app.post("/wishlist", async (req, res) => {
            try {
                const { userId, productId } = req.body;

                if (!userId || !productId) {
                    return res.status(400).send({
                        message: "User ID and Product ID are required",
                    });
                }

                const existingItem = await wishlistCollection.findOne({
                    userId,
                    productId,
                });

                if (existingItem) {
                    return res.status(409).send({
                        message: "Product already exists in wishlist",
                    });
                }

                const result = await wishlistCollection.insertOne({
                    userId,
                    productId,
                    createdAt: new Date(),
                });

                res.status(201).send({
                    message: "Product added to wishlist",
                    insertedId: result.insertedId,
                });
            } catch (error) {
                res.status(500).send({ message: "Failed to add product to wishlist" });
            }
        });

        // Remove product from wishlist
        app.delete("/wishlist/:productId", async (req, res) => {
            try {
                const { userId } = req.query;
                const { productId } = req.params;

                if (!userId) {
                    return res.status(400).send({ message: "User ID is required" });
                }

                const result = await wishlistCollection.deleteOne({
                    userId,
                    productId,
                });

                if (result.deletedCount === 0) {
                    return res.status(404).send({
                        message: "Wishlist item not found",
                    });
                }

                res.send({ message: "Product removed from wishlist" });
            } catch (error) {
                res.status(500).send({ message: "Failed to remove wishlist item" });
            }
        });

        app.listen(port, () => {
            console.log(`Server running on port ${port}`);
        });
    } catch (error) {
        console.error(error);
    }
};

run().catch(console.dir);