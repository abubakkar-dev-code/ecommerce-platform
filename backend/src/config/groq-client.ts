import Groq from "groq-sdk";
import { env}  from "./env";
const groq = new Groq({
  apiKey: env.GROQ_API,
  timeout: 30000,
  maxRetries: 2,
});



export default groq