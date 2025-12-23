
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from "@google/genai";

const SYSTEM_INSTRUCTION = `
你是一位精通东方面相学和周易玄学的资深命理大师。
根据用户上传的自拍照和咨询事项，进行深度分析。
必须返回严格的 JSON 格式，不得包含 Markdown 标签。
你观察的不只是外貌，还有那一刻的气色和时辰与求测事项的契合度。
`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isCompliant: { type: Type.BOOLEAN, description: "图片是否包含清晰的人脸且符合规范" },
    complianceReason: { type: Type.STRING, description: "如果不符合规范的原因" },
    faceAnalysis: {
      type: Type.OBJECT,
      properties: {
        forehead: { type: Type.STRING, description: "天庭/额头分析" },
        eyes: { type: Type.STRING, description: "灵窗/眼睛分析" },
        nose: { type: Type.STRING, description: "财帛/鼻子分析" },
        mouth: { type: Type.STRING, description: "出纳/嘴巴分析" },
        overall: { type: Type.STRING, description: "面部整体气色总结" }
      },
      required: ["forehead", "eyes", "nose", "mouth", "overall"]
    },
    eventAnalysis: {
      type: Type.OBJECT,
      properties: {
        status: { type: Type.STRING, description: "吉凶等级（如：大吉、吉、平、凶、大凶）" },
        score: { type: Type.NUMBER, description: "1-100 的契合度评分" },
        summary: { type: Type.STRING, description: "一句话核心批注" },
        advice: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "给用户的 3-4 条具体行为建议"
        },
        remedy: { type: Type.STRING, description: "一句化解或转运的密语" }
      },
      required: ["status", "score", "summary", "advice", "remedy"]
    },
    timeReflection: { type: Type.STRING, description: "结合当前时辰的推演" }
  },
  required: ["isCompliant", "faceAnalysis", "eventAnalysis", "timeReflection"]
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS 已经在 Vercel 函数中默认处理或可通过同域解决，这里保持简洁
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { image, event, time } = req.body;
  const apiKey = process.env.API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: '后端 API_KEY 未配置' });
  }

  try {
    const base64Data = image.split(',')[1] || image;
    const mimeType = image.split(',')[0].split(':')[1]?.split(';')[0] || 'image/jpeg';

    const ai = new GoogleGenAI({ apiKey });
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { text: `【当前时间】：${time}\n【求测事项】：${event}` },
          { inlineData: { mimeType, data: base64Data } }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.75,
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('天机暂时无法读取，模型未返回有效信息。');
    }

    res.status(200).json(JSON.parse(resultText));
    
  } catch (error: any) {
    console.error('Analysis Error:', error);
    
    // 捕获常见的 429 错误并返回友好信息
    if (error.message?.includes('429') || error.status === 429) {
      return res.status(429).json({ 
        error: '天机不可泄露过频。',
        detail: '您的访问频率过快（Gemini 免费版限制），请等待 60 秒后再试。' 
      });
    }

    res.status(500).json({ 
      error: '命理演算中断',
      detail: error.message || '请检查网络或稍后再试。'
    });
  }
}
