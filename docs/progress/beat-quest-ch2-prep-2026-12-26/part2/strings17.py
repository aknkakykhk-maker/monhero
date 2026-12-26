"""17話のラウンド判定案。各 action は（その場で解決した動作、参加者）。"""
from itertools import product

def finish(standing, actions, defeated=False):
    if defeated:
        return '勝利'
    if not standing:
        return '全滅'
    lit = set()
    for kind, actors in actions:
        if kind in ('攻撃', '単独EX攻撃', '合体攻撃'):
            lit.update(actors)
    return '開' if set(standing) <= lit else '閉'

tests = [
    ('A', [('攻撃','A')], '開'),
    ('ABC', [('攻撃','AA'),('回復','B'),('支援','C')], '閉'),
    ('AB', [('ためる','AB')], '閉'),
    ('ABC', [('攻撃','AB'),('行動不能','C')], '閉'),
    ('ABC', [('合体攻撃','AB'),('攻撃','C')], '開'),
    ('ABC', [('合体攻撃','AB'),('回復','C')], '閉'),
    ('ABC', [('合体攻撃','ABC')], '開'),
    ('ABC', [('合体支援','AB'),('単独EX攻撃','C')], '閉'),
    ('AB', [('合体支援','AB'),('攻撃','AB')], '開'),
    ('AB', [('反撃準備','AB')], '閉'),
    ('AB', [('攻撃','ABC')], '開'),
    ('AB', [('攻撃','AC')], '閉'),
    ('', [], '全滅'),
]
for alive, events, expected in tests:
    assert finish(alive, events)==expected
assert finish('AB', [], True)=='勝利'
assert [finish('AB',[('攻撃',p)]) for p in ('A','B','AB','AB','A')]==['閉','閉','開','開','閉']

# 3枠各々が既に倒れた、攻撃済、未攻撃、停止中のいずれか。
# 次は全員の停止が解け、通常攻撃が可能になる例を検証。
n=0
for state in product(('倒','攻','待','止'),repeat=3):
    live=[i for i,s in enumerate(state) if s!='倒']
    result=finish(live, [('攻撃',[i]) for i,s in enumerate(state) if s=='攻'])
    if not live:
        assert result=='全滅'
    else:
        assert (result=='開') == ('待' not in state and '止' not in state)
        assert finish(live, [('攻撃',live)])=='開'
        n+=1
print('個別',len(tests)+2,'組合せ',4**3,'生存ありの再試行',n)
