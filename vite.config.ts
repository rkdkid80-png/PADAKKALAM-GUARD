import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({ plugins:[react()], root:"dashboard", server:{port:5173,proxy:{"/api":"http://localhost:3000","/auth":"http://localhost:3000","/socket.io":"http://localhost:3000",ws:true}}, build:{outDir:"../dist/dashboard",emptyOutDir:true} });
