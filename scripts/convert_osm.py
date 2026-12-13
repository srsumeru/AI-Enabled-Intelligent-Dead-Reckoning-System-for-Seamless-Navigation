"""Convert a regional OSM XML extract into a compact V3 bundle (Python standard library)."""
import argparse,json,pathlib,xml.etree.ElementTree as ET
def convert(source,name):
    root=ET.parse(source).getroot()
    if root.tag!='osm':raise ValueError('Expected OSM XML')
    def tags(element):return {t.get('k'):t.get('v') for t in element.findall('tag')}
    return {'format':'intellinav-map-v3','name':name,'attribution':'© OpenStreetMap contributors · ODbL 1.0','source':'https://www.openstreetmap.org/copyright','nodes':[{'id':n.get('id'),'lat':float(n.get('lat')),'lon':float(n.get('lon')),'tags':tags(n)} for n in root.findall('node')],'ways':[{'id':w.get('id'),'nodes':[n.get('ref') for n in w.findall('nd')],'tags':tags(w)} for w in root.findall('way')],'relations':[{'id':r.get('id'),'tags':tags(r),'members':[dict(m.attrib) for m in r.findall('member')]} for r in root.findall('relation')]}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');p.add_argument('--name',default='Imported OSM region');a=p.parse_args()
    data=convert(a.source,a.name);pathlib.Path(a.output).write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
    print(len(data['nodes']),'nodes;',len(data['ways']),'ways;',len(data['relations']),'relations')
