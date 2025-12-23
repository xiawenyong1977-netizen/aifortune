
import type { VercelRequest, VercelResponse } from '@vercel/node';

const SYSTEM_INSTRUCTION = `
你是一位精通东方面相学和周易玄学的资深命理大师。
根据用户上传的自拍照和咨询事项，进行深度分析。
必须返回严格的 JSON 格式，不得包含 Markdown 标签。
`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isCompliant: { type: "BOOLEAN" },
    complianceReason: { type: "STRING" },
    faceAnalysis: {
      type: "OBJECT",
      properties: {
        forehead: { type: "STRING" },
        eyes: { type: "STRING" },
        nose: { type: "STRING" },
        mouth: { type: "STRING" },
        overall: { type: "STRING" }
      },
      required: ["forehead", "eyes", "nose", "mouth", "overall"]
    },
    eventAnalysis: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING" },
        score: { type: "NUMBER" },
        summary: { type: "STRING" },
        advice: { type: "ARRAY", items: { type: "STRING" } },
        remedy: { type: "STRING" }
      },
      required: ["status", "score", "summary", "advice", "remedy"]
    },
    timeReflection: { type: "STRING" }
  },
  required: ["isCompliant", "faceAnalysis", "eventAnalysis", "timeReflection"]
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '仅支持 POST 请求' });
  }

  const { image, event, time } = req.body;
  const apiKey = process.env.API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: '后端 API_KEY 未配置' });
  }

  try {
    const base64Data = image.split(',')[1] || image;
    const mimeType = image.split(',')[0].split(':')[1]?.split(';')[0] || 'image/jpeg';

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    
    const googleResponse = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{
          parts: [
            { text: `【当前时间】：${time}\n【求测事项】：${event}` },
            { inlineData: { mimeType, data: base64Data } }
          ]
        }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.8
        }
      })
    });

    const data = await googleResponse.json();
    
    if (!googleResponse.ok) {
      return res.status(googleResponse.status).json({ 
        error: data.error?.message || 'Gemini API 响应异常' 
      });
    }

    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    res.status(200).json(JSON.parse(resultText));
    
  } catch (error: any) {
    res.status(500).json({ error: `分析失败: ${error.message}` });
  }
}
