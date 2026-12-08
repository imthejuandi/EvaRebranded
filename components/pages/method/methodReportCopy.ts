/** Copy for the fictional June report on Cómo funciona. No patient data. */
export const methodReportCopy = {
  "es": {
    "wholePanelSummary": {
      "beginner": [
        "En este informe, 11 de 15 resultados están dentro de sus rangos EVA. Entre ellos hay dos medidas distintas: una refleja el promedio de azúcar en sangre de los últimos meses; la otra mide la insulina en ayunas al momento de la toma.",
        "En el perfil de grasas, solo el colesterol LDL está por encima de su rango. La PCR ultrasensible, que puede señalar inflamación, y la creatinina también quedaron por encima de sus rangos. La vitamina D fue el único resultado por debajo."
      ],
      "advanced": [
        "En este informe, 11 de 15 resultados están dentro de sus rangos EVA. La HbA1c (5,2 %) refleja la glucosa promedio de los últimos dos a tres meses. La insulina en ayunas (8,4 µIU/mL) corresponde al momento de la toma. Estos dos resultados no permiten establecer por sí solos la sensibilidad a la insulina.",
        "El LDL-C (103 mg/dL) es el único marcador del perfil lipídico por encima de su rango EVA. La PCR ultrasensible (2,1 mg/L) también está por encima, pero una sola toma no permite establecer si esa señal de inflamación persiste. La creatinina está por encima y la vitamina D es el único resultado por debajo."
      ]
    },
    "interpretations": {
      "apob": "Ayuda a estimar cuántas partículas que pueden contribuir a formar placa circulan en la sangre. La cantidad estimada está dentro del rango EVA.",
      "triglycerides": "Son grasas que el cuerpo guarda y usa como energía. La cantidad en sangre después del ayuno está dentro del rango EVA.",
      "hdl": "El HDL lleva colesterol de vuelta al hígado. La cantidad de colesterol que transporta está dentro del rango EVA.",
      "ldl": "El LDL lleva colesterol a distintas partes del cuerpo. Aquí supera el rango EVA. Si se mantiene elevado durante años, puede favorecer la acumulación de placa en las arterias.",
      "hscrp": "Es una señal de inflamación que se mide en la sangre. Aquí está por encima del rango EVA. Cuando se mantiene elevada, se asocia con mayor riesgo de problemas del corazón y las arterias.",
      "hba1c": "Refleja el promedio de azúcar en sangre de los últimos dos a tres meses. El resultado está dentro del rango EVA.",
      "insulin": "Ayuda a que el azúcar de la sangre entre a las células para que la usen como energía. El nivel en ayunas está dentro del rango EVA.",
      "uric-acid": "Es un desecho que se forma al descomponer ciertas sustancias de las células y los alimentos. Los riñones eliminan gran parte. El nivel en sangre está dentro del rango EVA.",
      "ferritin": "Es la proteína que almacena hierro. Este indicador de tus reservas de hierro está dentro del rango EVA.",
      "vitamin-d": "Ayuda a absorber el calcio que mantiene fuertes los huesos. Aquí está por debajo del rango EVA. Niveles mucho más bajos que este, si se mantienen, pueden debilitar los huesos.",
      "b12": "Ayuda a mantener los nervios sanos y a formar glóbulos rojos. El nivel en sangre está dentro del rango EVA.",
      "tsh": "Es la señal que le dice a la tiroides cuánta hormona producir. Esa señal está dentro del rango EVA.",
      "alt": "Ayuda al hígado a procesar partes de las proteínas. Puede subir en la sangre si se dañan las células del hígado. Aquí está dentro del rango EVA.",
      "ggt": "Es una enzima que puede subir cuando hay problemas en el hígado o en los conductos que llevan la bilis. Aquí está dentro del rango EVA.",
      "creatinine": "Es un desecho de los músculos que eliminan los riñones. Aquí supera el rango EVA. La creatina registrada puede elevarla sin cambiar la filtración. Si el valor refleja una caída sostenida de la filtración, aumenta el riesgo de perder función renal."
    },
    "actions": [
      {
        "title": "Creatinina · El dato que cambia la lectura",
        "keys": [
          "creatinine"
        ],
        "source": "kidney",
        "meaning": "La creatinina es un desecho que los riñones filtran. El resultado de 1,24 mg/dL está por encima del rango EVA del ejemplo. Si el aumento refleja que los riñones filtran menos de forma sostenida, hay más riesgo de perder función renal con los años. Aquí hay un dato que cambia la lectura: la creatina registrada puede subir la creatinina sin reducir la filtración.",
        "help": "En un estudio de validación, combinar creatinina y cistatina C dio estimaciones más precisas de cómo filtran los riñones que usar solo la creatinina."
      },
      {
        "title": "LDL y ApoB · Leer los dos juntos",
        "keys": [
          "ldl",
          "apob"
        ],
        "source": "lipids",
        "meaning": "El LDL de 103 mg/dL está por encima del rango EVA del ejemplo; la ApoB de 78 mg/dL está dentro. El LDL mide cuánto colesterol llevan las partículas LDL y la ApoB ayuda a estimar cuántas partículas pueden contribuir a formar placa. A lo largo de los años, una mayor exposición al LDL favorece la acumulación de placa en las arterias del corazón.",
        "help": "En un ensayo controlado, sustituir parte de las grasas saturadas por insaturadas redujo el LDL. Un metaanálisis de ensayos también encontró un LDL más bajo con un mayor aporte de fibra soluble."
      },
      {
        "title": "Vitamina D · Qué significa estar por debajo",
        "keys": [
          "vitamin-d"
        ],
        "source": "vitamin-d",
        "meaning": "La vitamina D ayuda a absorber el calcio que mantiene los huesos fuertes. El resultado de 28 ng/mL está por debajo del rango EVA del ejemplo. En un estudio de casi 20 años, las fracturas que requirieron hospitalización fueron más frecuentes entre quienes empezaron con menos de 20 ng/mL, un nivel más bajo que el de este ejemplo.",
        "help": "Un metaanálisis de ensayos en adultos encontró que los alimentos fortificados con vitamina D aumentaron, en promedio, los niveles de vitamina D en sangre."
      }
    ]
  },
  "en": {
    "wholePanelSummary": {
      "beginner": [
        "In this report, 11 of 15 results are within their EVA ranges. Two of those tests tell you different things: one reflects average blood sugar over the past few months, while the other measures fasting insulin at the time of the draw.",
        "Within the lipid profile, only LDL cholesterol is above its range. High-sensitivity CRP, which can signal inflammation, and creatinine are also above their ranges. Vitamin D is the only result below range."
      ],
      "advanced": [
        "In this report, 11 of 15 results are within their EVA ranges. HbA1c (5.2%) reflects average blood sugar over the past two to three months. Fasting insulin (8.4 µIU/mL) reflects the level at the time of the draw. These two results alone do not establish insulin sensitivity.",
        "LDL-C (103 mg/dL) is the only lipid marker above its EVA range. High-sensitivity CRP (2.1 mg/L) is also above its range, but one sample cannot establish whether that inflammatory signal persists. Creatinine is above its range, and vitamin D is the only result below range."
      ]
    },
    "interpretations": {
      "apob": "It helps estimate how many particles that can contribute to plaque are circulating in the blood. The estimated number is within the EVA range.",
      "triglycerides": "These are fats the body stores and uses for energy. The amount in the blood after fasting is within the EVA range.",
      "hdl": "HDL carries cholesterol back to the liver. The amount of cholesterol it carries is within the EVA range.",
      "ldl": "LDL carries cholesterol to different parts of the body. This reading is above the EVA range. When LDL stays elevated over the years, it can contribute to plaque buildup in the arteries.",
      "hscrp": "It is a signal of inflammation measured in the blood. This reading is above the EVA range. When it stays elevated, it is linked to a higher risk of heart and artery problems.",
      "hba1c": "It reflects average blood sugar over the past two to three months. This result is within the EVA range.",
      "insulin": "It helps move sugar from the blood into cells so they can use it for energy. The fasting level is within the EVA range.",
      "uric-acid": "It is a waste product formed when the body breaks down certain substances in cells and food. The kidneys remove much of it. The blood level is within the EVA range.",
      "ferritin": "It is the protein that stores iron. This marker of your iron stores is within the EVA range.",
      "vitamin-d": "It helps the body absorb the calcium that keeps bones strong. This reading is below the EVA range. Much lower levels than this, if sustained, can weaken bones.",
      "b12": "It helps keep nerves healthy and make red blood cells. The blood level is within the EVA range.",
      "tsh": "It signals the thyroid to make thyroid hormones. The strength of that signal is within the EVA range.",
      "alt": "It helps the liver process parts of proteins. It can rise in the blood when liver cells are damaged. This reading is within the EVA range.",
      "ggt": "It is an enzyme that can rise when there are problems with the liver or the tubes that carry bile. This reading is within the EVA range.",
      "creatinine": "It is a waste product from muscles that the kidneys remove. This reading is above the EVA range. The recorded creatine use can raise it without changing filtration. If the reading reflects a sustained drop in filtration, the risk of losing kidney function increases."
    },
    "actions": [
      {
        "title": "Creatinine · Why creatine matters",
        "keys": [
          "creatinine"
        ],
        "source": "kidney",
        "meaning": "Creatinine is a waste product the kidneys filter out. The result of 1.24 mg/dL is above the example EVA range. If the rise reflects a sustained drop in how well the kidneys filter, the risk of losing more kidney function rises over time. Here, the recorded creatine use matters: creatine can raise creatinine without reducing filtration.",
        "help": "In a validation study, combining creatinine and cystatin C estimated kidney filtration more accurately than using creatinine alone."
      },
      {
        "title": "LDL and ApoB · Read them together",
        "keys": [
          "ldl",
          "apob"
        ],
        "source": "lipids",
        "meaning": "LDL of 103 mg/dL is above the example EVA range, while ApoB of 78 mg/dL is within it. LDL tells you how much cholesterol LDL particles carry. ApoB helps estimate the number of particles that can contribute to plaque. Over the years, greater LDL exposure promotes plaque buildup in the arteries that supply the heart.",
        "help": "In a controlled trial, replacing some saturated fat with unsaturated fat lowered LDL. A meta-analysis of trials also found lower LDL with higher soluble fiber intake."
      },
      {
        "title": "Vitamin D · What a below-range result means",
        "keys": [
          "vitamin-d"
        ],
        "source": "vitamin-d",
        "meaning": "Vitamin D helps the body absorb the calcium that keeps bones strong. The result of 28 ng/mL is below the example EVA range. In a study that followed adults for nearly 20 years, fractures requiring hospitalization were more common in people who started below 20 ng/mL, a lower level than the one in this example.",
        "help": "A meta-analysis of trials in adults found that vitamin D-fortified foods increased blood vitamin D levels on average."
      }
    ]
  }
} as const;
