
/**
 * 天机面相 - Cloudflare Worker 后端服务 (生产增强版 v13)
 * 解决方案：使用原生 fetch 替代 SDK，彻底解决模块加载失败问题
 */

const SYSTEM_INSTRUCTION = `
你是一位精通东方面相学和周易玄学的资深命理大师。
根据用户上传的自拍照和咨询事项，进行深度分析。
必须返回严格的 JSON 格式，不得包含 Markdown 标签。
`;

// 定义原生的 JSON Schema (REST API 格式)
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

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Expose-Headers": "X-CF-Colo",
    };

    // 处理跨域预检
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // 获取当前 Cloudflare 节点代码 (诊断用)
    const colo = request.cf?.colo || "Unknown";

    try {
      const bodyText = await request.text();
      if (!bodyText) throw new Error("请求体为空");
      
      let payload;
      try {
        payload = JSON.parse(bodyText);
      } catch (e) {
        throw new Error("无效的 JSON 输入");
      }

      const { image, event, time } = payload;
      const apiKey = env.API_KEY;

      if (!apiKey) {
        return new Response(JSON.stringify({ error: "环境变量 API_KEY 未配置。" }), { 
          status: 500, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }

      const base64Data = image.split(',')[1] || image;
      const mimeType = image.split(',')[0].split(':')[1]?.split(';')[0] || 'image/jpeg';

      // 构造 Google Gemini REST API 请求
      const model = "gemini-3-flash-preview";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      
      const googleResponse = await fetch(apiUrl, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{
            parts: [
              { text: `【当前时间】：${time}\n【求测事项】：${event}\n分析此面相在此刻对该事项的影响。` },
              { inlineData: { mimeType: mimeType, data: base64Data } }
            ]
          }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
            temperature: 0.8
          }
        })
      });

      if (googleResponse.ok) {
        const data = await googleResponse.json();
        // 提取生成的 JSON 文本
        const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        
        return new Response(resultText, {
          headers: { 
            ...corsHeaders, 
            "Content-Type": "application/json", 
            "X-CF-Colo": colo 
          }
        });
      } else {
        const errorData = await googleResponse.json();
        let errorMsg = errorData.error?.message || "Google API 调用失败";
        
        // 专门处理地区受限错误
        if (errorMsg.includes("location is not supported")) {
          return new Response(JSON.stringify({ 
            error: "地区受限", 
            detail: `当前节点 [${colo}] 无法直接访问 Gemini。请在配置中尝试开启 Smart Placement。`,
            colo: colo
          }), { 
            status: 403, 
            headers: { ...corsHeaders, "Content-Type": "application/json", "X-CF-Colo": colo } 
          });
        }

        return new Response(JSON.stringify({ error: `API 错误: ${errorMsg}`, colo: colo }), { 
          status: googleResponse.status, 
          headers: { ...corsHeaders, "Content-Type": "application/json", "X-CF-Colo": colo } 
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: `系统故障: ${error.message}`, colo: colo }), {
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json", "X-CF-Colo": colo }
      });
    }
  }
};
