const Client = require("@elastic/elasticsearch").Client;
const fs = require("fs");
const crypto = require("crypto");

const waitForElasticsearch = async (client, timeout) => {
    const waitUntil = new Date(Date.now() + timeout);
    while (new Date() < waitUntil) {
        try {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            await client.cat.health();
            return;
        } catch (e) {
            console.log("Waiting for local Elasticsearch to start..");
        }
    }
    throw Error(`Elasticsearch did not start up within ${timeout}ms`);
};

const seedIndex = async (client, index) => {
    const path = `${__dirname}/documents`;

    const directory = fs.readdirSync(path);
    let count = 0;
    for await (const entry of directory) {
        if (fs.statSync(`${path}/${entry}`).isFile()) {
            count += 1;
            const id = crypto.randomUUID(); // entry.replace(".json", "");
            const fileContent = await fs.promises.readFile(`${path}/${entry}`, "utf8");
            await client.index({
                index,
                id,
                document: JSON.parse(fileContent),
            });
        }
    }
    console.log(`Added ${count} documents to index ${index}`);
};

const createAndSeedIndices = async () => {
    const client = new Client({ node: "http://localhost:9200" });
    await waitForElasticsearch(client, 60 * 1000);

    const index = "percolator";
    const fileContent = await fs.promises.readFile(`${__dirname}/schema.json`, "utf8");
    const schema = JSON.parse(fileContent);

    await client.indices.delete({ index, ignore_unavailable: true });
    await client.indices.create({ index, body: schema });
    console.log(`Created index ${index}`);

    await seedIndex(client, "percolator");
};

createAndSeedIndices().then();

