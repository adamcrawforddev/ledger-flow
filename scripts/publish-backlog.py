"""Preview or publish the reviewed LedgerFlow backlog. Requires Python 3 and gh."""
import argparse,json,pathlib,subprocess,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]; DATA=ROOT/'docs/backlog'; REPO='adamcrawforddev/ledger-flow'
def load(n): return json.loads((DATA/(n+'.json')).read_text(encoding='utf-8'))
def gh(*args): return subprocess.run(['gh',*args],cwd=ROOT,check=True,text=True,encoding='utf-8',stdout=subprocess.PIPE).stdout.strip()
def api(path,*args): return gh('api',f'repos/{REPO}/{path}',*args)
def pages(path): return [x for page in json.loads(api(path,'--paginate','--slurp')) for x in page]
def body(i,links=None):
    deps=', '.join(f'{d} (#{links[d]})' if links and d in links else d for d in i['dependencies']) or 'None'
    return '\n'.join([f'<!-- ledgerflow-backlog:{i["id"]} -->',f'## Objective\n{i["title"]}.',f'## Dependencies\n{deps}', '## Specification references', ', '.join(i['requirements']) or 'Foundation / delivery backlog', ', '.join(i['decisions']), 'Read AGENTS.md, docs/delivery-backlog.md and applicable requirements, architecture, database, API, frontend and testing specifications before editing.', '## Acceptance criteria', *['- [ ] '+x for x in i['acceptance']], '## Verification', ', '.join(i['tests']) or 'Applicable specification checks and acceptance criteria above.', 'Test IDs spanning multiple slices are completed incrementally; full journeys are gated by QA-01. Apply relevant security/API matrix, positive/negative/boundary tests and CI gates. Record actual commands and results; do not weaken tests.', '## Out of scope',i['out_of_scope'],'## Definition of done','- [ ] Review implementation and tests against referenced specifications.\n- [ ] Run applicable verification and update development diary.\n- [ ] Report blockers and deviations; maintainer reviews before commit, push or closure.'])+'\n'
def main():
    p=argparse.ArgumentParser(); mode=p.add_mutually_exclusive_group(required=True); mode.add_argument('--dry-run',action='store_true'); mode.add_argument('--apply',action='store_true'); a=p.parse_args(); issues=load('issues'); ms=load('milestones'); labels=load('labels'); seen=set(); mids={m['id'] for m in ms}; names={l['name'] for l in labels}|{'documentation'}
    for i in issues:
        assert i['id'] not in seen and set(i['dependencies'])<=seen and i['milestone'] in mids and set(i['labels']+[i['priority']])<=names,i['id']; seen.add(i['id'])
    if a.dry_run:
        print('DRY RUN — no network or repository changes'); print(json.dumps(ms,indent=2)); print(json.dumps(labels,indent=2));
        for i in issues: print('\n'+i['id']+' '+i['title']+' ['+i['milestone']+']\n'+body(i))
        return
    actual=json.loads(gh('repo','view','--json','nameWithOwner'))['nameWithOwner'];
    if actual.lower()!=REPO.lower(): raise RuntimeError('Wrong repository: '+actual)
    existing=pages('issues?state=all&per_page=100'); links={};
    for e in existing:
        if 'pull_request' in e: continue
        for i in issues:
            if f'<!-- ledgerflow-backlog:{i["id"]} -->' in (e.get('body') or ''):
                if i['id'] in links: raise RuntimeError('Duplicate marker: '+i['id'])
                links[i['id']]=e['number']
            elif e['title']==f'[{i["id"]}] {i["title"]}': raise RuntimeError('Matching title without marker; review manually: '+e['title'])
    current_labels={l['name'] for l in pages('labels?per_page=100')}
    for l in labels:
        if l['name'] not in current_labels: gh('label','create',l['name'],'--repo',REPO,'--color',l['color'],'--description',l['description'])
    current_ms={m['title']:m for m in pages('milestones?state=all&per_page=100')}; nums={}
    for m in ms:
        title=m['id']+' - '+m['title']; existing_m=current_ms.get(title)
        if existing_m: nums[m['id']]=existing_m['number']; continue
        args=['-X','POST','-f','title='+title]
        if m['due_on']: args+=['-f','due_on='+m['due_on']+'T23:59:59Z']
        nums[m['id']]=json.loads(api('milestones',*args))['number']
    for i in issues:
        if i['id'] in links: print('Existing',i['id'],links[i['id']]); continue
        args=['-X','POST','-f','title='+f'[{i["id"]}] {i["title"]}','-f','body='+body(i,links),'-F','milestone='+str(nums[i['milestone']])]
        for l in [i['priority'],*i['labels']]: args+=['-f','labels[]='+l]
        e=json.loads(api('issues',*args)); links[i['id']]=e['number']; print('Created',i['id'],e['html_url'],flush=True)
    (DATA/'published-issues.json').write_text(json.dumps(links,indent=2)+'\n',encoding='utf-8')
if __name__=='__main__':
    try: main()
    except (RuntimeError,subprocess.CalledProcessError,AssertionError) as e: sys.exit(str(e))
