// Fixed local address and model. Never send a complete game state to this adapter.
const endpoint = "http://localhost:11434/api/";
export const model = "qwen3.5:4b";
const transport = { redirect:"error", credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer" };

export async function checkModel(request = fetch) {
  const response = await request(endpoint + "tags", { ...transport, signal:AbortSignal.timeout(3000) });
  if (!response.ok) throw Error("offline");
  const { models } = await response.json();
  return models.some(item => item.name === model || item.model === model);
}

export async function choosePlan(snapshot, signal, request = fetch) {
  const ids = snapshot.options.map(option => option.id);
  const response = await request(endpoint + "chat", {
    ...transport, method:"POST", headers:{"Content-Type":"application/json"}, signal,
    body:JSON.stringify({
      model, stream:false, think:false,
      options:{temperature:0, num_predict:48},
      format:{
        type:"object", properties:{choice:{type:"integer",enum:ids}},
        required:["choice"], additionalProperties:false
      },
      messages:[
        {role:"system", content:"Choose the best listed creature play for your side (bot). Consider life, power, health, blockers and play style. Aggro favors fast attacks, control favors defense, midrange balances them. Choose option 0 on ties. Return only JSON with the integer choice ID."},
        {role:"user", content:JSON.stringify(snapshot)}
      ]
    })
  });
  if (!response.ok) throw Error("offline");
  const data = await response.json();
  const result = JSON.parse(data.message.content);
  if (!Number.isInteger(result?.choice) || !ids.includes(result.choice) || Object.keys(result).length !== 1) {
    throw Error("invalid");
  }
  return result.choice;
}
