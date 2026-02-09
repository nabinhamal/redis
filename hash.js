const client = require('./client');

async function init() {
    const key = 'user:1';

    // Set multiple hash fields at once (field-value pairs)
    await client.hset(key, {
        name: 'Alice',
        email: 'alice@example.com',
        age: '30',
    });

    // Get a single field
    const name = await client.hget(key, 'name');
    console.log('Name:', name);

    // Get all fields as an object
    const user = await client.hgetall(key);
    console.log('User:', user);

    // Optional: expire the whole hash after 60 seconds
    await client.expire(key, 60);

    // Check if a field exists
    const hasEmail = await client.hexists(key, 'email');
    console.log('Has email:', hasEmail);
}

init().catch(console.error);
