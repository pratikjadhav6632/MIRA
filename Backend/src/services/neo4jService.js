const neo4j = require("neo4j-driver");

let driver;

try {
  const uri = process.env.NEO4J_URI;
  const user = process.env.NEO4J_USER;
  const password = process.env.NEO4J_PASSWORD;

  if (uri && user && password) {
    driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
    console.log("Connected to Neo4j successfully");
  } else {
    console.warn("Neo4j credentials missing in .env - Graph DB disabled.");
  }
} catch (error) {
  console.error("Failed to connect to Neo4j:", error.message);
}

/**
 * Executes a write transaction to insert nodes and relationships
 * @param {string} userId - The user this graph belongs to
 * @param {Array} relationships - Extracted relationships e.g., [{ subject: "Sam", relation: "LOVES", object: "Pizza" }]
 */
const saveRelationships = async (userId, relationships) => {
  if (!driver || !relationships || relationships.length === 0) return;

  const session = driver.session();
  try {
    for (const rel of relationships) {
      if (!rel.subject || !rel.relation || !rel.object) continue;

      // Cypher query to MERGE nodes and relationships.
      // We tie everything to the specific userId to ensure data privacy across users.
      const query = `
        MERGE (s:Entity {name: $subject, userId: $userId})
        MERGE (o:Entity {name: $object, userId: $userId})
        MERGE (s)-[r:\`${rel.relation.toUpperCase().replace(/\s+/g, '_')}\`]->(o)
        RETURN s, r, o
      `;
      
      await session.executeWrite(tx => 
        tx.run(query, {
          subject: rel.subject.trim().toLowerCase(),
          object: rel.object.trim().toLowerCase(),
          userId: userId.toString(),
        })
      );
    }
  } catch (error) {
    console.error("Neo4j Write Error:", error.message);
  } finally {
    await session.close();
  }
};

module.exports = {
  saveRelationships,
  driver
};
