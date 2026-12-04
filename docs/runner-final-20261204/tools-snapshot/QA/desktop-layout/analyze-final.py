"""J06 endpoint/geometry assertions; optical review remains explicit."""
import json, pathlib, sys, hashlib

root = pathlib.Path(sys.argv[1])
cases=[]
def near(a,b,t=.35): return abs(a-b)<=t
for receipt in sorted(root.glob('*/receipt.json')):
    d=json.loads(receipt.read_text())
    states={s['label']:s for s in d['states']}
    checks={
        'noPageOrHarnessErrors':not d.get('error') and not d.get('errors'),
        'browserClosed':d.get('browserClosed') is True,
        'allFourStates':all(n in states for n in ('hero','question','evidence','question-return')),
    }
    if checks['allFourStates']:
        q,e,r=[states[n] for n in ('question','evidence','question-return')]
        checks.update({
            'hydratedFinalMarker':all(s['version']=='final-20261204' for s in states.values()),
            'fontsReady':all(s['fontsStatus']=='loaded' for s in states.values()),
            'noHorizontalOverflow':all(s['documentWidth']<=s['viewport']['w']+1 for s in states.values()),
            'sameSettledCameraAcrossQER':q['pose']==e['pose']==r['pose'],
            'nativeASupportDimensions':all((s['A']['width'],s['A']['height'])==(2880,3072) for s in states.values()),
            'photographicBFullHD':(e['B']['width'],e['B']['height'])==(1920,1080),
            'BEndFrame147':e['B']['frame']=='147',
            'nativeAFinal299Hold':near(q['A']['currentTime'],5,.02),
            'readingInkAtReading':all(float(s['ink']['css']['opacity'])==1 for s in (q,e,r)),
            'allAChildrenExtendedOnly':all(
                (x['rect']['w']==0 and x['rect']['h']==0 and 'runner-arc-focus-frames' in x['class']) or (
                near(x['rect']['w'],s['sourcePlane']['w']*1.5) and
                near(x['rect']['h'],s['sourcePlane']['h']*3072/1080) and
                near(x['rect']['x'],s['sourcePlane']['x']-s['sourcePlane']['w']/2))
                for s in states.values() for x in s['surfaces']),
            'BRemainsOriginalPlane':all(near(e['B']['rect'][k],e['sourcePlane'][k]) for k in ('x','y','w','h')),
            'nativeProportions':near(e['B']['rect']['w']/e['B']['rect']['h'],1920/1080,.0001),
        })
        pre=d['trace']['prewords']
        checks['prewordInkAndBoundaryZero']=len(pre)>=12 and all(float(x['computedInk'] or 0)==0 and float(x['computedBoundary'] or 0)==0 and x['first']==0 and x['ink']==0 for x in pre)
        if d['w']>720:
            checks['desktopSideCopy517']=all(near(s['copy']['rect']['x'],d['w']*.517) for s in states.values())
            checks['desktopEvidenceFullyVisible']=e['evidence']['rect']['y']>=-1 and e['evidence']['rect']['bottom']<=d['h']+1 and e['evidence']['scrollHeight']<=e['evidence']['clientHeight']+1
            checks['desktopQuestionFullyVisible']=q['question']['rect']['y']>=0 and q['question']['rect']['bottom']<=d['h']
        else:
            checks['mobileBottom14px']=all(near(s['copy']['rect']['bottom']-float(s['copy']['css']['paddingBottom'].removesuffix('px')), d['h']-14) for s in (q,e,r))
            checks['mobileEvidenceReadableOrScrolls']=e['evidence']['rect']['y']>=0 and e['evidence']['rect']['bottom']<=d['h']+1 and (e['evidence']['scrollHeight']<=e['evidence']['clientHeight']+1 or 'evidence-scrolled-bottom' in states)
    case={'case':receipt.parent.name,'checks':checks,'pass':all(checks.values()),'failed':[k for k,v in checks.items() if not v],'receiptSHA256':hashlib.sha256(receipt.read_bytes()).hexdigest()}
    cases.append(case)
report={'judge':'J06','scope':'Actual Chromium endpoint and computed responsive geometry; independent optical review is additional. No timing/device certification.','cases':cases,'caseCount':len(cases),'allMeasuredChecksPass':all(c['pass'] for c in cases)}
(root/'geometry-analysis.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'cases':len(cases),'failed':[{c['case']:c['failed']} for c in cases if not c['pass']],'checks':sum(len(c['checks']) for c in cases)}))
