import { createChemOpsHttpServer } from './app';

const port = Number(process.env.PORT || 4000);
const server = createChemOpsHttpServer();

server.listen(port, '0.0.0.0', () => {
  console.log(`[ChemOps VN B2B API] Listening on http://127.0.0.1:${port}/api/v1/health`);
});
