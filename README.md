# Reproduction case for circuit breaker issue in Elasticsearch 9.3.2

## Steps to reproduce

1. `docker compose up` - starts Elasticsearch & Kibana.
2. `npm install`
3. `npm run setup` - creates index & adds documents with searches for percolation.
4. `npm run percolate-query` - runs a percolate query in a loop and prints out the request circuit breaker stats, until the query fails.

You should observe that the memory counter for the request circuit breaker increases with every request and never goes down again. Once the circuit breaker trips, all requests are rejected, until the instance is restarted.
Putting more documents into the index and adding more documents to the percolate request increases the amount of memory "leaked".
The behavior does not occur if you change the Elasticsearch version to 9.3.1.
