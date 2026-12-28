"use client";
import ReactMarkdown from "react-markdown";import remarkMath from "remark-math";import remarkGfm from "remark-gfm";import rehypeKatex from "rehype-katex";
/** Markdown + KaTeX renderer. Loaded lazily so the login and home screens don't wait for ~400 KB of maths/markdown code. */
export default function Md({text}:{text:string}){return <ReactMarkdown remarkPlugins={[remarkGfm,remarkMath]} rehypePlugins={[rehypeKatex]}>{text}</ReactMarkdown>}
