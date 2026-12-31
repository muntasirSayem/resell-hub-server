require("dotenv").config();

const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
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

        // Update user profile
        app.patch("/users/:id", async (req, res) => {
            try {
                const { id } = req.params;
                const { name, photo, phone, location } = req.body;

                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: "Invalid user ID" });
                }

                if (!name?.trim()) {
                    return res.status(400).send({ message: "Name is required" });
                }

                const updateData = {
                    name: name.trim(),
                    photo: photo || "",
                    phone: phone || "",
                    location: location || "",
                    updatedAt: new Date(),
                };

                const result = await usersCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: updateData }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).send({ message: "User not found" });
                }

                res.send({ message: "Profile updated successfully" });
            } catch (error) {
                res.status(500).send({ message: "Failed to update profile" });
            }
        });

        // Update user role
        app.patch("/users/:id/role", async (req, res) => {
            try {
                const { id } = req.params;
                const { role } = req.body;

                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: "Invalid user ID" });
                }

                if (!["buyer", "seller", "admin"].includes(role)) {
                    return res.status(400).send({ message: "Invalid user role" });
                }

                const result = await usersCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { role, updatedAt: new Date() } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).send({ message: "User not found" });
                }

                res.send({ message: "User role updated successfully" });
            } catch (error) {
                res.status(500).send({ message: "Failed to update user role" });
            }
        });

        // Update user status
        app.patch("/users/:id/status", async (req, res) => {
            try {
                const { id } = req.params;
                const { status } = req.body;

                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: "Invalid user ID" });
                }

                if (!["active", "blocked"].includes(status)) {
                    return res.status(400).send({ message: "Invalid user status" });
                }

                const result = await usersCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { status, updatedAt: new Date() } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).send({ message: "User not found" });
                }

                res.send({ message: "User status updated successfully" });
            } catch (error) {
                res.status(500).send({ message: "Failed to update user status" });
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

        // Add new product
        app.post("/products", async (req, res) => {
            try {
                const {
                    title,
                    category,
                    condition,
                    price,
                    images,
                    description,
                    sellerInfo,
                } = req.body;

                if (
                    !title?.trim() ||
                    !category ||
                    !condition ||
                    !description?.trim() ||
                    !Array.isArray(images) ||
                    !images.length ||
                    !sellerInfo?.userId ||
                    !sellerInfo?.name ||
                    !sellerInfo?.email
                ) {
                    return res.status(400).send({
                        message: "Please provide all required product details",
                    });
                }

                if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
                    return res.status(400).send({
                        message: "Please provide a valid product price",
                    });
                }

                const productData = {
                    title: title.trim(),
                    category,
                    condition,
                    price: Number(price),
                    images,
                    description: description.trim(),
                    sellerInfo: {
                        userId: sellerInfo.userId,
                        name: sellerInfo.name,
                        email: sellerInfo.email,
                        phone: sellerInfo.phone || "",
                    },
                    status: "available",
                };

                const result = await productsCollection.insertOne(productData);

                res.status(201).send({
                    message: "Product added successfully",
                    insertedId: result.insertedId,
                });
            } catch (error) {
                res.status(500).send({ message: "Failed to add product" });
            }
        });

        // Delete product
        app.delete("/products/:id", async (req, res) => {
            try {
                const { id } = req.params;

                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: "Invalid product ID" });
                }

                const result = await productsCollection.deleteOne({
                    _id: new ObjectId(id),
                });

                if (result.deletedCount === 0) {
                    return res.status(404).send({ message: "Product not found" });
                }

                res.send({ message: "Product deleted successfully" });
            } catch (error) {
                res.status(500).send({ message: "Failed to delete product" });
            }
        });

        // Update product status
        app.patch("/products/:id/status", async (req, res) => {
            try {
                const { id } = req.params;
                const { status } = req.body;

                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: "Invalid product ID" });
                }

                if (!["available", "rejected"].includes(status)) {
                    return res.status(400).send({ message: "Invalid product status" });
                }

                const result = await productsCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { status } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).send({ message: "Product not found" });
                }

                res.send({ message: "Product status updated successfully" });
            } catch (error) {
                res.status(500).send({ message: "Failed to update product status" });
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


        // Place a new order
        app.post("/orders", async (req, res) => {
            try {
                const { buyerId, productId } = req.body;

                if (!buyerId || !productId) {
                    return res.status(400).send({
                        message: "Buyer ID and Product ID are required",
                    });
                }

                if (!ObjectId.isValid(buyerId) || !ObjectId.isValid(productId)) {
                    return res.status(400).send({
                        message: "Invalid buyer or product ID",
                    });
                }

                // Find buyer
                const buyer = await usersCollection.findOne({
                    _id: new ObjectId(buyerId),
                });

                if (!buyer) {
                    return res.status(404).send({ message: "Buyer not found" });
                }

                if (buyer.role !== "buyer" || buyer.status !== "active") {
                    return res.status(403).send({
                        message: "Only active buyers can place orders",
                    });
                }

                // Find product
                const product = await productsCollection.findOne({
                    _id: new ObjectId(productId),
                });

                if (!product) {
                    return res.status(404).send({ message: "Product not found" });
                }

                if (product.status !== "available") {
                    return res.status(400).send({
                        message: "This product is not available",
                    });
                }

                // Prevent ordering own product
                if (buyerId === product.sellerInfo.userId) {
                    return res.status(400).send({
                        message: "You cannot order your own product",
                    });
                }

                // Prevent duplicate orders
                const existingOrder = await ordersCollection.findOne({
                    "buyerInfo.userId": buyerId,
                    productId: productId,
                });

                if (existingOrder) {
                    return res.status(409).send({
                        message: "You have already ordered this product",
                    });
                }

                // Prepare order data
                const orderData = {
                    buyerInfo: {
                        userId: buyer._id.toString(),
                        name: buyer.name,
                        email: buyer.email,
                    },
                    sellerInfo: product.sellerInfo,
                    productId: product._id.toString(),
                    paymentStatus: "pending",
                    orderStatus: "pending",
                };

                const result = await ordersCollection.insertOne(orderData);

                res.status(201).send({
                    message: "Order placed successfully",
                    insertedId: result.insertedId,
                });
            } catch (error) {
                console.error("Order creation error:", error);
                res.status(500).send({
                    message: "Failed to place order",
                });
            }
        });


        // Update order status
        app.patch("/orders/:id", async (req, res) => {
            try {
                const { id } = req.params;
                const { orderStatus } = req.body;

                if (!ObjectId.isValid(id)) {
                    return res.status(400).send({ message: "Invalid order ID" });
                }

                const allowedStatuses = [
                    "pending",
                    "processing",
                    "shipped",
                    "delivered",
                    "cancelled",
                    "rejected",
                ];

                if (!allowedStatuses.includes(orderStatus)) {
                    return res.status(400).send({ message: "Invalid order status" });
                }

                const result = await ordersCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { orderStatus } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).send({ message: "Order not found" });
                }

                res.send({ message: "Order status updated successfully" });
            } catch (error) {
                res.status(500).send({ message: "Failed to update order status" });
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

                const result = await wishlistCollection.find({ userId }).toArray();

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

                if (!ObjectId.isValid(userId) || !ObjectId.isValid(productId)) {
                    return res.status(400).send({ message: "Invalid user or product ID" });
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

                const user = await usersCollection.findOne({
                    _id: new ObjectId(userId),
                });

                const product = await productsCollection.findOne({
                    _id: new ObjectId(productId),
                });

                if (!user) {
                    return res.status(404).send({ message: "User not found" });
                }

                if (!product) {
                    return res.status(404).send({ message: "Product not found" });
                }

                const wishlistData = {
                    userId,
                    userInfo: {
                        name: user.name,
                        email: user.email,
                    },
                    productId,
                    productInfo: {
                        title: product.title,
                        category: product.category,
                        condition: product.condition,
                        price: product.price,
                        images: product.images,
                        sellerInfo: product.sellerInfo,
                    },
                    createdAt: new Date(),
                };

                const result = await wishlistCollection.insertOne(wishlistData);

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