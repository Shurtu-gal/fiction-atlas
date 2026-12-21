import { along, type MapName } from './chart-names.ts';
import type { Point } from './atlas-types.ts';

type Box = {left:number;top:number;right:number;bottom:number};
const svg = <K extends keyof SVGElementTagNameMap>(tag:K) => document.createElementNS('http://www.w3.org/2000/svg',tag);
type Line = { feature:MapName; group:SVGGElement; guide:SVGPathElement; caption:SVGTextElement; length:number };
type Projection = (p: Point, local:boolean) => Point | undefined;
const distance = (a:Point,b:Point) => Math.hypot(a[0]-b[0],a[1]-b[1]);

// Only visible type is drawn. An invisible guide sets the curvature and never
// masquerades as a road, boundary or route. All dimensions here are CSS pixels.
export class MapLettering {
  private root = svg('svg');
  private lines: Line[] = [];
  private select: (label:MapName) => void;

  constructor(select: (label:MapName) => void) {
    this.select = select;
    this.root.classList.add('atlas-type');
    this.root.setAttribute('aria-hidden','true');
  }

  reset(container:HTMLElement, names:readonly MapName[], story?:ReadonlySet<string>) {
    this.root.replaceChildren();
    this.lines = [];
    container.prepend(this.root);
    for (const [i,feature] of names.entries()) {
      const group = svg('g'), guide = svg('path'), caption = svg('text'), text = svg('textPath');
      group.dataset.chartName = feature.id;
      if(story?.has(feature.id)) {
        group.classList.add('active-story');
        group.dataset.mapPanel=feature.id;
      }
      group.classList.add(feature.kind);
      guide.id = 'legend-path-' + i;
      guide.setAttribute('d','M 0 20 L 1400 20');
      text.setAttribute('href','#'+guide.id);
      text.setAttribute('startOffset','50%');
      text.textContent = feature.name;
      caption.setAttribute('text-anchor','middle');
      caption.addEventListener('click', () => this.select(feature));
      caption.append(text);
      group.append(guide,caption);
      this.root.append(group);
      this.lines.push({feature,group,guide,caption,length:0});
    }
    for (const line of this.lines) line.length = line.caption.getComputedTextLength() || line.feature.name.length*8;
    for (const line of this.lines) line.group.style.display='none';
  }

  draw(width:number,height:number, zoom:number, city:string|undefined, fog:boolean,
    selected:string, project:Projection, occupied:Box[]) {
    const lines = this.lines.slice().sort((a,b) => {
      const score = (l:Line) => l.feature.id === selected ? 100 : (l.feature.maps.length ? 6 : 0)
        + (l.feature.kind === 'hill' ? 5 : l.feature.kind === 'range' ? 4 : l.feature.kind === 'river' ? 3 : l.feature.kind === 'canal' ? 2 : 0);
      return score(b)-score(a);
    });
    for (const {feature:f,group,guide,length} of lines) {
      const active = selected === f.id;
      group.classList.toggle('chosen',active);
      group.style.display = 'none';
      if (city !== f.city || (!active && ((fog && !f.maps.length && !group.classList.contains('active-story')) || (!city && zoom < 1.45)))) continue;
      const points = f.path.map(point=>project(point,Boolean(city))).filter((p):p is Point=>!!p);
      if (points.length<2) continue;
      const span = points.slice(1).reduce((s,p,i) => s+distance(p,points[i]),0);
      if (!active && span < length*(city && f.kind === 'hill' ? .36 : city ? .54 : .75)) continue;
      if (points[0][0] > points[points.length-1][0]) points.reverse();
      const half = length*.5 + 9;
      const fraction = Math.min(.47,half / Math.max(1,span));
      let placed = false;
      for (const t of [.5,.38,.62,.24,.76]) {
        const p = along(points,t), a=along(points,Math.max(0,t-fraction)), b=along(points,Math.min(1,t+fraction));
        const dx=b[0]-a[0], dy=b[1]-a[1];
        let theta = Math.atan2(dy,dx);
        if (theta>Math.PI/2) theta-=Math.PI;
        if (theta< -Math.PI/2) theta+=Math.PI;
        if (city && f.kind !== 'river' && f.kind !== 'canal' && f.kind !== 'road') theta=Math.max(-.48,Math.min(.48,theta));
        const c=Math.cos(theta),s=Math.sin(theta);
        const bend = Math.max(-half*.21,Math.min(half*.21,((a[1]+b[1])/2-p[1])*c-((a[0]+b[0])/2-p[0])*s));
        // A small lake, quay or market should still be visible beneath its name.
        const point = city && (f.kind === 'water' || f.kind === 'landmark') && span < length*1.6;
        const offsets = active ? (point ? [-22,22,-39,39,0] : [0,-19,20,-36,39]) : (point ? [-16,16,0] : [0,-12,13]);
        for (const offset of offsets) {
          const x = p[0] - s*offset, y = p[1] + c*offset + 3;
          const ex = Math.abs(c*half)+Math.abs(s*10)+Math.abs(s*bend);
          const ey = Math.abs(s*half)+Math.abs(c*11)+Math.abs(c*bend);
          const box={left:x-ex,right:x+ex,top:y-ey-3,bottom:y+ey};
          if (box.left<5||box.top<5||box.right>width-5||box.bottom>height-5) continue;
          if (occupied.some(r=>box.left<r.right+3&&box.right>r.left-3&&box.top<r.bottom+2&&box.bottom>r.top-2)) continue;
          guide.setAttribute('d','M '+(-half)+' '+bend+' Q 0 '+(-bend)+' '+half+' '+bend);
          group.setAttribute('transform','translate('+x+' '+y+') rotate('+(theta*180/Math.PI)+')');
          group.style.display='';
          occupied.push(box);
          placed=true;
          break;
        }
        if (placed) break;
      }
    }
  }
}
