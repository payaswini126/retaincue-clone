import app from './app.js';

const port = Number(process.env.PORT ?? 4310);
app.listen(port, () => console.log(`Tarry API on http://localhost:${port}`));
