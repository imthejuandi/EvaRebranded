"use client";
import * as React from "react";
import * as JSXRuntime from "react/jsx-runtime";
export {useSiteLanguage as useArchivedSiteLanguage} from "@/components/site/SiteLanguage";
export const getReact=()=>React;
export const getJSXRuntime=()=>JSXRuntime;
// The exact retained Lt calls its Vite loader with an EMPTY dependency list.
// Retain the loader microtask/error-event contract without importing the old router.
export function preloadDependencyFree(loader,_dependencies){
 return Promise.resolve().then(()=>loader().catch(error=>{
  const event=new Event("vite:preloadError",{cancelable:true});
  event.payload=error;
  window.dispatchEvent(event);
  if(!event.defaultPrevented)throw error;
 }));
}
