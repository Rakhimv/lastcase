import Fastify from 'fastify'

const app = Fastify({logger: true})

app.get('/health', async() => {
    return {status : 'ok'}
})

await app.listen({host: '127.0.0.1', port: 3001})