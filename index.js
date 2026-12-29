require('dotenv').config();

const express = require('express');
const { MongoClient, ServerApiVersion } = require("mongodb");
const cors = require('cors');

const app = express();
const port = process.env.PORT;

app.use(cors())
app.use(express.json());

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
}
);


const run = async () => {
    try {
        await client.connect();
        await client.db("admin").command({ ping: 1 });

        const db = client.db("resell-hub");
        const productsCollection = db.collection("products");

        app.get('/', (req, res) => {
            res.send('This is the server of resell-hub')
        })

        app.get('/products', async (req, res) => {
            const result = await productsCollection.find().toArray();
            res.send(result);
        });

        app.listen(port, () => {
            console.log(`Server running on port ${port}`)
        })


    } finally {

    }
}

run().catch(console.dir);
