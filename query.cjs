const Client = require("@elastic/elasticsearch").Client;
const fs = require("fs");

const getDocuments = async () => {
    const path = `${__dirname}/query-documents`;

    const directory = fs.readdirSync(path);
    let count = 0;
    let docs = [];
    for (const entry of directory) {
        if (fs.statSync(`${path}/${entry}`).isFile()) {
            const fileContent = await fs.promises.readFile(`${path}/${entry}`, "utf8");
            docs.push(JSON.parse(fileContent));
            count += 1;
        }
    }
    return docs;
};

const percolate = async () => {
    const docs = await getDocuments();
    const query = {
        "bool": {
            "must": [
                {
                    "percolate": {
                        "field": "search_term.query",
                        "documents": docs,
                    }
                },
                {"term": {"search_term.user": "kuno1"}},
            ]
        }
    }
    const client = new Client({node: "http://localhost:9200"});
    const res = await client.search({
        index: "percolator", query
    });
    const cat = await client.cat.circuitBreaker({ circuit_breaker_patterns: "request" });
    console.log(`Request circuit breaker: ${cat}`);
    const failed = res._shards.failures?.length > 1;
    if (failed)
        console.log(JSON.stringify(res, null, 2));
    return failed;
}

const sleep = async (timeout=1000) => {
    await new Promise((resolve) => setTimeout(resolve, timeout));
}

const runUntilFailure = async (err, result) => {
    let failed = false;
    do {
        failed = await percolate();
        await sleep(1000);
    } while(!failed);
}

runUntilFailure().catch(console.log)
