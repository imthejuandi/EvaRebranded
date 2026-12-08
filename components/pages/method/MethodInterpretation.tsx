'use client';
import {useSiteLanguage} from '@/components/site/SiteLanguage';

export default function MethodInterpretation() {
  const {locale, href} = useSiteLanguage();
  const w = (es:string,en:string) => locale === 'en' ? en : es;
  return <section id="despues-del-informe" className="restored-chapter" aria-labelledby="despues-del-informe-title"><div className="restored-inner">
    <p className="restored-kicker">{w('DESPUÉS DEL INFORME','AFTER THE REPORT')}</p>
    <h2 id="despues-del-informe-title">{w('El resultado no cambia. Lo que entiendes, sí.','Same result. A clearer picture.')}</h2>
    <div className="restored-essay"><p className="restored-lead">{w('Elige cómo quieres leerlo.','Choose how you want to read it.')}</p><div>
    <p>{w('La explicación sencilla y la técnica responden la misma pregunta. Solo cambia el nivel de detalle.','The simple and technical explanations answer the same question. Only the level of detail changes.')}</p></div></div>
    <div className="restored-three method-interpretation-choices">
      <article><h3>{w('Rango de EVA','EVA range')}</h3><p>{w('Cada biomarcador que EVA interpreta tiene un rango de EVA. Puedes ver si tu resultado está dentro, por encima o por debajo. Esta comparación no es un diagnóstico.','Each biomarker EVA interprets has an EVA range. You can see whether your result is within, above, or below it. This comparison is not a diagnosis.')}</p><a href={href('/es/science')}>{w('Ver un ejemplo','See an example')}</a></article>
      <article><h3>EVA Score</h3><p>{w('Si hay suficientes datos, también puedes ver tu EVA Score con el informe que subes gratis.','With enough data, you can also get your EVA Score from the report you upload for free.')}</p><a href={href('/es/upload')}>{w('Subir mi análisis','Upload my report')}</a></article>
    </div>
  </div></section>;
}
