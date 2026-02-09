const client = require('./client');


async function init() {
    // await client.set('msg:1:text', 'Hello, World!');
    await client.expire('msg:1:text', 10);
    const result = await client.get('msg:1:text');
    console.log("Result: ", result);
}

init().catch(console.error);