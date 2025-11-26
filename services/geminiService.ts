import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, Job } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert file to base64
export const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const parseResume = async (file: File): Promise<UserProfile> => {
  const filePart = await fileToGenerativePart(file);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        filePart,
        { text: "Analyze this resume. Extract the candidate's name, email, list of skills, work experience summaries, education, and infer likely job preferences (roles, locations) based on the content. Return valid JSON." }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          email: { type: Type.STRING },
          skills: { type: Type.ARRAY, items: { type: Type.STRING } },
          experience: { type: Type.ARRAY, items: { type: Type.STRING } },
          education: { type: Type.ARRAY, items: { type: Type.STRING } },
          preferences: {
            type: Type.OBJECT,
            properties: {
              roles: { type: Type.ARRAY, items: { type: Type.STRING } },
              locations: { type: Type.ARRAY, items: { type: Type.STRING } },
              type: { type: Type.STRING, enum: ['internship', 'full-time', 'contract', 'scholarship'] }
            }
          }
        }
      }
    }
  });

  if (!response.text) throw new Error("Failed to parse resume");
  return JSON.parse(response.text) as UserProfile;
};

export const searchOpportunities = async (profile: UserProfile): Promise<Job[]> => {
  const query = `Find recent ${profile.preferences.type} opportunities for ${profile.preferences.roles.join(' or ')} in ${profile.preferences.locations.join(' or ')}.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: query,
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction: "You are a specialized recruitment agent. Find real, active job listings. Extract the title, company, location, and a brief description/snippet. Also provide the URL if available from the search grounding."
    }
  });

  // Since Google Search grounding doesn't always return perfect JSON structure automatically via schema when combined with tools in some contexts,
  // we will ask for a structured summary in a second pass or rely on the text. 
  // However, for this specific 'agent' feel, let's try to parse the natural language result or grounding chunks.
  
  // Strategy: The model will return text describing jobs. We can parse the grounding chunks or the text. 
  // To make it robust for the app, let's ask the model to format its findings as JSON in the text response explicitly.
  
  const listingResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Based on the previous search results, create a JSON list of 3-5 distinct opportunities found. 
    Format: [{ "title": "...", "company": "...", "location": "...", "description": "...", "url": "..." }].
    
    Search Context: ${response.text}
    Grounding Data: ${JSON.stringify(response.candidates?.[0]?.groundingMetadata?.groundingChunks || [])}
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            company: { type: Type.STRING },
            location: { type: Type.STRING },
            description: { type: Type.STRING },
            url: { type: Type.STRING }
          }
        }
      }
    }
  });

  const rawJobs = JSON.parse(listingResponse.text || "[]");
  
  return rawJobs.map((job: any, index: number) => ({
    id: `job-${Date.now()}-${index}`,
    ...job,
    matchScore: 0, // Calculated later
    status: 'new',
    dateFound: new Date().toISOString(),
    source: 'Google Search'
  }));
};

export const matchJob = async (profile: UserProfile, job: Job): Promise<{ score: number; reason: string }> => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `
      Candidate Profile: ${JSON.stringify(profile)}
      Job Description: ${JSON.stringify(job)}
      
      Evaluate the match between the candidate and this job. 
      Return a JSON object with a 'score' (0-100 integer) and a 'reason' (short string explanation).
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          reason: { type: Type.STRING }
        }
      }
    }
  });

  return JSON.parse(response.text || '{ "score": 0, "reason": "Analysis failed" }');
};

export const generateApplication = async (profile: UserProfile, job: Job): Promise<{ coverLetter: string; formFields: any }> => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `
      Candidate: ${JSON.stringify(profile)}
      Job: ${JSON.stringify(job)}
      
      Task:
      1. Write a compelling, professional cover letter tailored to this job.
      2. Extract/infer standard application form field values (firstName, lastName, email, phone, linkedin, portfolio, referral).
      
      Return JSON.
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          coverLetter: { type: Type.STRING },
          formFields: {
            type: Type.OBJECT,
            properties: {
              firstName: { type: Type.STRING },
              lastName: { type: Type.STRING },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              linkedin: { type: Type.STRING },
              portfolio: { type: Type.STRING },
              referral: { type: Type.STRING }
            }
          }
        }
      }
    }
  });

  return JSON.parse(response.text || "{}");
};