import { geoQueryTool } from '../tools/geoQuery.tool.js';

export async function queryGeo(req, res) {
  const result = await geoQueryTool.execute(req.body);
  res.json(result);
}
