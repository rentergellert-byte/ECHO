type Point = {x:number;y:number};

// Clip only the invisible hit surface. The artwork and its label can extend
// past the midpoint between stars, while a tap always belongs to the nearer one.
export function fitHitAreas(points:Point[],targets:(HTMLElement|null)[]){
  const half=22;
  for(let i=0;i<points.length;i++){
    const target=targets[i];
    if(!target)continue;
    const origin=points[i];
    let polygon:Point[]|undefined;
    for(let j=0;j<points.length;j++){
      if(i===j)continue;
      const dx=points[j].x-origin.x, dy=points[j].y-origin.y;
      if(Math.abs(dx)>=half*2||Math.abs(dy)>=half*2)continue;
      const mid=(dx*dx+dy*dy)/2;
      const cell=polygon??[{x:-half,y:-half},{x:half,y:-half},{x:half,y:half},{x:-half,y:half}];
      const clipped:Point[]=[];
      for(let k=0;k<cell.length;k++){
        const a=cell[k], b=cell[(k+1)%cell.length];
        const da=a.x*dx+a.y*dy-mid, db=b.x*dx+b.y*dy-mid;
        if(da<=0)clipped.push(a);
        if((da<0)!==(db<0)){
          const s=da/(da-db);
          clipped.push({x:a.x+(b.x-a.x)*s,y:a.y+(b.y-a.y)*s});
        }
      }
      polygon=clipped;
    }
    const path=polygon?'polygon('+polygon.map(p=>(p.x+half).toFixed(1)+'px '+(p.y+half).toFixed(1)+'px').join(',')+')':'none';
    if(target.style.clipPath!==path)target.style.clipPath=path;
  }
}

