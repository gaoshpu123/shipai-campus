
// javascript-astar 0.4.1
// http://github.com/bgrins/javascript-astar
// Freely distributable under the MIT License.
// Implements the astar search algorithm in javascript using a Binary Heap.
// Includes Binary Heap (with modifications) from Marijn Haverbeke.
// http://eloquentjavascript.net/appendix2.html

(function(definition) {
    /* global module, define */
    if(typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = definition();
    } else if(typeof define === 'function' && define.amd) {
        define([], definition);
    } else {
        var exports = definition();
        window.astar = exports.astar;
        window.Graph = exports.Graph;
    }
})(function() {

function pathTo(node){
    var curr = node,
        path = [];
    while(curr.parent) {
        path.unshift(curr);
        curr = curr.parent;
    }
    return path;
}

function getHeap() {
    return new BinaryHeap(function(node) {
        return node.f;
    });
}

var astar = {
    /**
    * Perform an A* Search on a graph given a start and end node.
    * @param {Graph} graph
    * @param {GridNode} start
    * @param {GridNode} end
    * @param {Object} [options]
    * @param {bool} [options.closest] Specifies whether to return the
               path to the closest node if the target is unreachable.
    * @param {Function} [options.heuristic] Heuristic function (see
    *          astar.heuristics).
    */
    search: function(graph, start, end, options) {
        graph.cleanDirty();
        options = options || {};
        var heuristic = options.heuristic || astar.heuristics.manhattan,
            closest = options.closest || false;

        var openHeap = getHeap(),
            closestNode = start; // set the start node to be the closest if required

        start.h = heuristic(start, end);

        openHeap.push(start);

        while(openHeap.size() > 0) {

            // Grab the lowest f(x) to process next.  Heap keeps this sorted for us.
            var currentNode = openHeap.pop();

            // End case -- result has been found, return the traced path.
            if(currentNode === end) {
                return pathTo(currentNode);
            }

            // Normal case -- move currentNode from open to closed, process each of its neighbors.
            currentNode.closed = true;

            // Find all neighbors for the current node.
            var neighbors = graph.neighbors(currentNode);

            for (var i = 0, il = neighbors.length; i < il; ++i) {
                var neighbor = neighbors[i];

                if (neighbor.closed || neighbor.isWall()) {
                    // Not a valid node to process, skip to next neighbor.
                    continue;
                }

                // The g score is the shortest distance from start to current node.
                // We need to check if the path we have arrived at this neighbor is the shortest one we have seen yet.
                var gScore = currentNode.g + neighbor.getCost(currentNode),
                    beenVisited = neighbor.visited;

                if (!beenVisited || gScore < neighbor.g) {

                    // Found an optimal (so far) path to this node.  Take score for node to see how good it is.
                    neighbor.visited = true;
                    neighbor.parent = currentNode;
                    neighbor.h = neighbor.h || heuristic(neighbor, end);
                    neighbor.g = gScore;
                    neighbor.f = neighbor.g + neighbor.h;
                    graph.markDirty(neighbor);
                    if (closest) {
                        // If the neighbour is closer than the current closestNode or if it's equally close but has
                        // a cheaper path than the current closest node then it becomes the closest node
                        if (neighbor.h < closestNode.h || (neighbor.h === closestNode.h && neighbor.g < closestNode.g)) {
                            closestNode = neighbor;
                        }
                    }

                    if (!beenVisited) {
                        // Pushing to heap will put it in proper place based on the 'f' value.
                        openHeap.push(neighbor);
                    }
                    else {
                        // Already seen the node, but since it has been rescored we need to reorder it in the heap
                        openHeap.rescoreElement(neighbor);
                    }
                }
            }
        }

        if (closest) {
            return pathTo(closestNode);
        }

        // No result was found - empty array signifies failure to find path.
        return [];
    },
    // See list of heuristics: http://theory.stanford.edu/~amitp/GameProgramming/Heuristics.html
    heuristics: {
        manhattan: function(pos0, pos1) {
            var d1 = Math.abs(pos1.x - pos0.x);
            var d2 = Math.abs(pos1.y - pos0.y);
            return d1 + d2;
        },
        diagonal: function(pos0, pos1) {
            var D = 1;
            var D2 = Math.sqrt(2);
            var d1 = Math.abs(pos1.x - pos0.x);
            var d2 = Math.abs(pos1.y - pos0.y);
            return (D * (d1 + d2)) + ((D2 - (2 * D)) * Math.min(d1, d2));
        }
    },
    cleanNode:function(node){
        node.f = 0;
        node.g = 0;
        node.h = 0;
        node.visited = false;
        node.closed = false;
        node.parent = null;
    }
};

/**
* A graph memory structure
* @param {Array} gridIn 2D array of input weights
* @param {Object} [options]
* @param {bool} [options.diagonal] Specifies whether diagonal moves are allowed
*/
function Graph(gridIn, options) {
    options = options || {};
    this.nodes = [];
    this.diagonal = !!options.diagonal;
    this.grid = [];
    for (var x = 0; x < gridIn.length; x++) {
        this.grid[x] = [];

        for (var y = 0, row = gridIn[x]; y < row.length; y++) {
            var node = new GridNode(x, y, row[y]);
            this.grid[x][y] = node;
            this.nodes.push(node);
        }
    }
    this.init();
}

Graph.prototype.init = function() {
    this.dirtyNodes = [];
    for (var i = 0; i < this.nodes.length; i++) {
        astar.cleanNode(this.nodes[i]);
    }
};

Graph.prototype.cleanDirty = function() {
    for (var i = 0; i < this.dirtyNodes.length; i++) {
        astar.cleanNode(this.dirtyNodes[i]);
    }
    this.dirtyNodes = [];
};

Graph.prototype.markDirty = function(node) {
    this.dirtyNodes.push(node);
};

Graph.prototype.neighbors = function(node) {
    var ret = [],
        x = node.x,
        y = node.y,
        grid = this.grid;

    // West
    if(grid[x-1] && grid[x-1][y]) {
        ret.push(grid[x-1][y]);
    }

    // East
    if(grid[x+1] && grid[x+1][y]) {
        ret.push(grid[x+1][y]);
    }

    // South
    if(grid[x] && grid[x][y-1]) {
        ret.push(grid[x][y-1]);
    }

    // North
    if(grid[x] && grid[x][y+1]) {
        ret.push(grid[x][y+1]);
    }

    if (this.diagonal) {
        // Southwest
        if(grid[x-1] && grid[x-1][y-1]) {
            ret.push(grid[x-1][y-1]);
        }

        // Southeast
        if(grid[x+1] && grid[x+1][y-1]) {
            ret.push(grid[x+1][y-1]);
        }

        // Northwest
        if(grid[x-1] && grid[x-1][y+1]) {
            ret.push(grid[x-1][y+1]);
        }

        // Northeast
        if(grid[x+1] && grid[x+1][y+1]) {
            ret.push(grid[x+1][y+1]);
        }
    }

    return ret;
};

Graph.prototype.toString = function() {
    var graphString = [],
        nodes = this.grid, // when using grid
        rowDebug, row, y, l;
    for (var x = 0, len = nodes.length; x < len; x++) {
        rowDebug = [];
        row = nodes[x];
        for (y = 0, l = row.length; y < l; y++) {
            rowDebug.push(row[y].weight);
        }
        graphString.push(rowDebug.join(" "));
    }
    return graphString.join("\n");
};

function GridNode(x, y, weight) {
    this.x = x;
    this.y = y;
    this.weight = weight;
}

GridNode.prototype.toString = function() {
    return "[" + this.x + " " + this.y + "]";
};

GridNode.prototype.getCost = function(fromNeighbor) {
    // Take diagonal weight into consideration.
    if (fromNeighbor && fromNeighbor.x != this.x && fromNeighbor.y != this.y) {
        return this.weight * 1.41421;
    }
    return this.weight;
};

GridNode.prototype.isWall = function() {
    return this.weight === 0;
};

function BinaryHeap(scoreFunction){
    this.content = [];
    this.scoreFunction = scoreFunction;
}

BinaryHeap.prototype = {
    push: function(element) {
        // Add the new element to the end of the array.
        this.content.push(element);

        // Allow it to sink down.
        this.sinkDown(this.content.length - 1);
    },
    pop: function() {
        // Store the first element so we can return it later.
        var result = this.content[0];
        // Get the element at the end of the array.
        var end = this.content.pop();
        // If there are any elements left, put the end element at the
        // start, and let it bubble up.
        if (this.content.length > 0) {
            this.content[0] = end;
            this.bubbleUp(0);
        }
        return result;
    },
    remove: function(node) {
        var i = this.content.indexOf(node);

        // When it is found, the process seen in 'pop' is repeated
        // to fill up the hole.
        var end = this.content.pop();

        if (i !== this.content.length - 1) {
            this.content[i] = end;

            if (this.scoreFunction(end) < this.scoreFunction(node)) {
                this.sinkDown(i);
            }
            else {
                this.bubbleUp(i);
            }
        }
    },
    size: function() {
        return this.content.length;
    },
    rescoreElement: function(node) {
        this.sinkDown(this.content.indexOf(node));
    },
    sinkDown: function(n) {
        // Fetch the element that has to be sunk.
        var element = this.content[n];

        // When at 0, an element can not sink any further.
        while (n > 0) {

            // Compute the parent element's index, and fetch it.
            var parentN = ((n + 1) >> 1) - 1,
                parent = this.content[parentN];
            // Swap the elements if the parent is greater.
            if (this.scoreFunction(element) < this.scoreFunction(parent)) {
                this.content[parentN] = element;
                this.content[n] = parent;
                // Update 'n' to continue at the new position.
                n = parentN;
            }
            // Found a parent that is less, no need to sink any further.
            else {
                break;
            }
        }
    },
    bubbleUp: function(n) {
        // Look up the target element and its score.
        var length = this.content.length,
            element = this.content[n],
            elemScore = this.scoreFunction(element);

        while(true) {
            // Compute the indices of the child elements.
            var child2N = (n + 1) << 1,
                child1N = child2N - 1;
            // This is used to store the new position of the element, if any.
            var swap = null,
                child1Score;
            // If the first child exists (is inside the array)...
            if (child1N < length) {
                // Look it up and compute its score.
                var child1 = this.content[child1N];
                child1Score = this.scoreFunction(child1);

                // If the score is less than our element's, we need to swap.
                if (child1Score < elemScore){
                    swap = child1N;
                }
            }

            // Do the same checks for the other child.
            if (child2N < length) {
                var child2 = this.content[child2N],
                    child2Score = this.scoreFunction(child2);
                if (child2Score < (swap === null ? elemScore : child1Score)) {
                    swap = child2N;
                }
            }

            // If the element needs to be moved, swap it, and continue.
            if (swap !== null) {
                this.content[n] = this.content[swap];
                this.content[swap] = element;
                n = swap;
            }
            // Otherwise, we are done.
            else {
                break;
            }
        }
    }
};

return {
    astar: astar,
    Graph: Graph
};

});


;

const objectData=/*SHIPAI:objectData*/null;


;

'use strict';
// The palette is stored on vertices, so the offline page needs neither network nor a second GLTF runtime.
const models={},windClock={value:0},cloths=[];
for(const [name,[data,tris]] of Object.entries(objectData)){
  const vb=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),dv=new DataView(vb.buffer);
  const count=vb.length/12,p=new Float32Array(count*3),n=new Int8Array(count*3),c=new Uint8Array(count*3);
  const rgb=new T.Color();
  for(let i=0;i<count;i++){
    const j=i*12;
    rgb.setRGB(vb[j+9]/255,vb[j+10]/255,vb[j+11]/255,T.SRGBColorSpace);
    for(let k=0;k<3;k++){
      p[i*3+k]=dv.getInt16(j+2*k,true)/4096;
      n[i*3+k]=dv.getInt8(j+6+k);
      c[i*3+k]=Math.round([rgb.r,rgb.g,rgb.b][k]*255);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('normal',new T.BufferAttribute(n,3,true));g.setAttribute('color',new T.BufferAttribute(c,3,true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(Uint8Array.from(atob(tris),c=>c.charCodeAt(0)).buffer),1));
  g.computeBoundingBox();const bb=g.boundingBox,size=bb.getSize(new V()),mid=bb.getCenter(new V());
  if(!name.startsWith('character')){
    g.translate(-mid.x,-bb.min.y,-mid.z);
    if(name.startsWith('building'))g.scale(1/size.x,1/size.y,1/size.z);
    else g.scale(1/size.y,1/size.y,1/size.y);
  }
  models[name]=geos[name]=g;
}
const leafMass=new T.MeshLambertMaterial({vertexColors:true});
const outsideMaterial=new T.MeshLambertMaterial({vertexColors:true});
function bigTree(name,x,z,h,phase){
  // Use the procedural trees here as well, including individual palm fronds.
  const prev=seed;seed=1+abs(floor(x*187+z*179+phase*31));
  if(name.startsWith('palm'))palm(x,z,h*.92);
  else tree(x,z,h*.91,0,false,true,true);
  seed=prev;
}
function windMaterial(m,canopy){
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-breeze'+canopy;
  m.onBeforeCompile=function(s,r){
    hook.call(this,s,r);s.uniforms.uBreeze=windClock;
    s.vertexShader='uniform float uBreeze;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 swaying=instanceMatrix*vec4(transformed,1.);
      vec3 anchor=instanceMatrix[3].xyz;
      float phase=dot(anchor.xz,vec2(.21,.125));
      float gust=sin(1.79*uBreeze-phase)+.39*sin(3.26*uBreeze+.8*phase+anchor.y);
      float power=${canopy?'smoothstep(.22,.97,position.y)*.19':'(.026+.096*smoothstep(.7,6.,anchor.y))*(.91+.46*position.y)'};
      swaying.xyz+=power*vec3(gust,.18*sin(3.4*uBreeze+phase+position.x*2.),.47*sin(2.13*uBreeze-phase));
      vec4 mvPosition=modelViewMatrix*swaying;
      gl_Position=projectionMatrix*mvPosition;
    `);
  };
}
function windSetup(){
  for(const m of [...sprays,...petalSprays])windMaterial(m,false);
  windMaterial(leafMass,true);
  const national=texture(768,512,ctx=>{
    ctx.fillStyle='#e11120';ctx.fillRect(0,0,768,512);ctx.scale(25.6,25.6);
    ctx.fillStyle='#ffdc2a';
    for(const [x,y] of [[5,5],[10,2],[12,4],[12,7],[10,9]]){
      const a=x===5?-PI/2:Math.atan2(5-y,5-x);
      ctx.beginPath();
      for(let j=0;j<10;j++){
        const r=(x===5?3:1)*(j%2?.381966:1),b=a+j*PI/5;
        ctx.lineTo(x+r*cos(b),y+r*sin(b));
      }
      ctx.closePath();ctx.fill();
    }
  });
  function flag(x,y,z,w,h,color){
    const g=new T.PlaneGeometry(1,1,28,10);
    const m=new T.MeshLambertMaterial({map:color?null:national,color:color||0xffffff,side:T.DoubleSide});
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.name=color?'正门彩旗':x>1?'行政楼国旗':'正门国旗';
    o.frustumCulled=false;scene.add(o);cloths.push({o,w,h,phase:x*.184});
  }
  flag(.022,13.94,23.05,1.98,1.32);
  flag(145.058,20.025,-302.90,5.4,3.6);
  for(const side of sides)[0xd94234,0xffc040,0x2781ce,0x268457].forEach((c,i)=>flag(side*(9.94+i*1.64),11.17,23.05,.8,1.97,c));
}
function windTick(t){
  windClock.value=t;
  for(const {o,w,h,phase} of cloths){
    o.visible=camera.position.distanceToSquared(o.position)<(w>3?330000:95000);
    if(!o.visible)continue;
    const g=o.geometry,p=g.attributes.position,uv=g.attributes.uv,th=t*3.53+phase;
    const gust=.77+.21*sin(.83*t+phase);
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i),a=9*u-th+1.3*v;
      p.setXYZ(i,w*u*(.955+.026*cos(a*.7)), -v*h-w*u*(.09-.042*gust+.029*sin(a)), w*u*gust*(.125*sin(a)+.039*sin(a*1.94+1.3*v)+.066*sin(th*.43)));
    }
    p.needsUpdate=true;g.computeVertexNormals();
  }
}

;

'use strict';
// Return the actual tread under the player's feet, relative to the existing .071 m shoe datum.
function stairSurface(x,z){
  // 264. Undo the small turn of the north entrance before selecting the
  // tread. Successive nosings overlap by 14 mm, so the upper tread wins.
  if(x+78>5.88&&x+78<13.78&&z>-370.9&&z<-367.45){
    const dx=x+78-9.885,dz=z+367.635,u=-.999390429*dx+.034910905*dz,v=-.034910905*dx-.999390429*dz;
    if(abs(u)<=3.808&&v>=1.617&&v<=3.071)
      return .675-.136*clamp(Math.ceil((v-1.991)/.36),0,3)-.071;
    if(abs(u)<=3.8&&v>=0&&v<1.617)return .65-.071;
  }
  // 237. The open glass entrance and the tiled vestibule share one slab.
  if(abs(x-481.205)<=5.49&&z>=-102.302&&z<=-97.931)return .1685-.071;
  // Same datum as district_field.arts_curve and district_artwalk._aw_walks.
  const west17=(x-9.6)/.743-68;
  if(abs(z+348.439)<1.296&&west17>=-104.50&&west17< -101.00)
    return .071+.144*clamp(1+floor((west17+104.5)/.328),1,5);
  if(abs(west17+64)<9.195&&z>=-371.702&&z<=-365.402)
    return .075+.118*clamp(1+floor((z+371.702)/.362),1,11);
  if(x>338&&x<363&&z> -43&&z<-11){
    const dx=x-364.335,dz=z+6.315,u=-.85252452*dx+.52268723*dz,v=-.52268723*dx-.85252452*dz;
    if(v>=11&&v<=37.8){
      const a=abs(u),h=.14+1.12*clamp((v-11)/14);
      if(a<1.56){
        if(v<=34.56)return h-.071;
        return .069+(a<=1.36?.14*clamp(1+floor((37.8-v)/.405),1,8):1.12*(37.8-v)/3.24);
      }
      if(a<=2.02)return h-.101;
      const stop=u>0?5.45:3.2;
      if(a<stop&&(u<0||v>22.5))return mix(h-.101,.029,(a-2.02)/(stop-2.02));
    }
  }
  if(x>119&&x<166&&z< -21&&z> -80){
    const h=mathRise4(x,z);if(h>0)return h;
  }
  if(abs(x-156.5)<7.82&&z> -112.96&&z< -102.2175){
    // Psychology lobby and five treads, centred at local z = 5.248 + .421*k.
    if(z<=-104.15)return .704;
    return .154*(5-clamp(floor((z+104.3225)/.421),0,4))-.071;
  }
  if(x< -158.39&&x> -162.62&&z> -355.4&&z< -352.8)
    return .27+.163*clamp(1+floor((-158.3865-x)/.307),1,9);
  if(x< -113&&x> -173&&z>-369.34&&z<-352.81){
    if(z< -366.50)return .075;
    if(z< -362.93||abs(x+156.2)<2.2)return .27;
  }
  if(abs(x+74.48)<3.749&&z>-184.1&&z< -181.105){
    const v=z+184.4;return .143*(4-clamp(floor((v-2.055)/.31),0,3))-.071;
  }
  if(x>351&&x<376&&z> -18&&z<1){
    const dx=x-364.335,dz=z+6.315,u=-.85252452*dx+.52268723*dz,v=-.52268723*dx-.85252452*dz;
    if(abs(u)<4.96&&v>.6&&v<6.73){
      if(v<2.5)return 1.203;
      if(v<2.89)return 1.048;
      if(v<4.276)return .899;
      return .041+.142*(6-clamp(floor((v-4.2225)/.417),0,5));
    }
  }
  if(abs(x-368)<10.43&&z> -80.69&&z< -75.14)
    return 1.203-.146*clamp(floor((z+80.69-2.3925)/.393),0,7);
  if(abs(x-601.48)<11.734&&z> -120.44&&z< -112.528){
    const u=abs(x-601.48),v=z+120.08;
    if(u<6.955&&v>0&&v<4.14)return 1.861;
    if(v>1.66&&v<4.16&&u>=6.955&&u<10.442)
      return max(.1255,1.928*(11-clamp(floor((u-6.954)/.316),0,10))/12-.0495);
    return .1255;
  }
  if(abs(x+135.513)<1.207&&z> -290.78&&z< -285.6015){
    if(z< -288.6535)return 1.88;
    return .183*(10-clamp(floor((z+288.7515)/.315),0,9))-.071;
  }
  return 0;
}
function detailedDistricts(){
  const keep=seed;seed=107357;
  function paving(points,w,color,y=.144){
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j];
      path(x,z,u,v,w+.29,0xb8b2a1,y-.012,.07);
      path(x,z,u,v,w,color,y,.049);
      if(j<points.length-1)disk(u,y-.027,v,w*.5,.052,color,w*.5,mat,false);
    }
  }
  const seat=(x,z)=>{
    box(x,.229,z,1.97,.244,.52,0x726f66);
    for(let j=-2;j<=2;j++)box(x,.452,z+.109*j,2.22,.091,.095,0x98704d);
    for(const s of sides)box(x+s*.81,.3,z,.16,.353,.561,0xbab7aa);
    wall(x,z,2.15,.48);
  };
  // 160722 27:17–28:28 and aerial 107 02:59–03:15. Connect the cut-off path.
  paving([[591,-311],[592.4,-307.8],[592,-304.5],[590.8,-301],[590.3,-298.4]],1.78,0xb3aa96,.16);
  paving([[554.7,-330.25],[556.5,-320],[561,-315.7],[571,-311],[582.2,-309],[591,-311]],1.83,0x986455,.141);
  paving([[591,-311],[601,-314.9],[605,-321.4],[606.5,-335.21]],1.72,0xa26b5c);
  for(const [x,z] of [[562,-315.9],[576,-309.9],[600,-314.6]]){
    box(x,.095,z,6.1,.081,4.88,0xbeb29d,0,mat,false);seat(x,z-1.83);
    for(const s of sides)disk(x+s*2.65,.29,z-1.72,.21,.32,stone);
    hedge(x,z-2.93,5.13,.83,.56);
    for(let j=-5;j<=5;j++)path(x+j*.52,z-1.43,x+j*.52,z+2.32,.016,0x958b80,.138,.01);
  }
  for(const [x,z,h] of [[551,-316,13],[553,-310,12],[560,-306,12],[567,-319,12],[572,-305,14],
    [577,-318,13],[585,-322,14],[588,-305,11],[595,-324,13],[598,-305,13],[609,-315,14]]){
    tree(x,z,h,0,false,true,true);hedge(x-.1,z+.23,3,.87,.58);
  }
  for(const [x,z] of [[557,-326],[571,-313.7],[589,-315],[602,-320],[594,-304]])lamp(x,z);
  for(let i=0;i<9;i++){
    const x=566.8+i*4.1,z=-300.19-(x-604.9)*.1216-1.94;
    if(abs(x-591)<2)continue;
    disk(x,.239,z,.22,.17,baseStone);ell(x,.47,z,.51,.51,.51,0xaaa99b,'ball');
    wall(x,z,.36,.36);
  }
  // 107 03:48–03:57. Small school athletics ground, distinct from the two university tracks.
  const track=new T.MeshLambertMaterial();
  surface(track,`
    vec2 q=worldPt.xz-vec2(800.,-508.);
    float r=length(vec2(q.x,max(0.,abs(q.y)-9.)));
    float lane=abs(fract(r-10.3)-.5);
    float field=texture2D(turf,q*.118).r;
    vec3 base=vec3(.43,.398,.333);
    if(r<14.8)base=mix(vec3(.397,.077,.05),vec3(.83,.77,.621),smoothstep(.43,.474,lane));
    if(r<10.68){
      base=vec3(.041,.195,.088)*(.88+.36*field);
      vec2 line=abs(abs(q)-vec2(8.1,14.));
      if((min(line.x,line.y)<.073&&abs(q.x)<8.14&&abs(q.y)<14.08)||(abs(q.y)<.07&&abs(q.x)<8.1)||abs(length(q)-3.)<.073)base=vec3(.83,.84,.726);
      if(abs(q.y)>9.2&&abs(q.y)<13.7&&abs(q.x)<3.)base=vec3(.403,.142,.122);
    }
    diffuseColor.rgb*=base*(.91+.18*grain(floor(q*26.)));
  `);
  instance('tile',800,.163,-508,32,50,1,0xffffff,-PI/2,0,0,track,false);
  for(const side of sides){
    const z=-508+side*14.3;
    for(const s of sides)beam([800+s*2.35,.17,z],[800+s*2.35,2.5,z],.108,ivory);
    beam([797.65,2.5,z],[802.35,2.5,z],.106,ivory);
    for(const s of sides)wall(800+s*2.35,z,.1,.1);
    paving([[800+side*17,-532],[800+side*17,-482]],1.87,0xa97466);
    for(let j=0;j<7;j++)bigTree(j%2?'oak':'detailed',800+side*20,-531+j*7.45,9+j%3,j*.49);
  }
  paving([[764,-482],[783,-482],[818,-482],[846,-482]],2.27,0xa46a55);
  paving([[764,-533],[817,-533],[843,-533]],2.12,0xb49d82);
  paving([[678,-453],[692,-454],[701,-462],[704,-474],[712,-478]],2.4,0xb2a493);
  paving([[691,-454],[699,-443],[698,-429],[706,-419]],2.1,0xa76e58);
  for(let j=0;j<9;j++)bigTree(j%2?'oak':'plateau',689+j%3*7.6,-474+j*6.3,11+j%5,j);
  // Northern residential courts, consistent with the row spacing in district_aerial.py.
  for(const z of [-542,-570]){
    paving([[473,z],[542,z],[607,z],[664,z]],3.82,0x93938d);
    for(let i=0;i<18;i++){
      const x=480+i*10.4;
      if(abs(x-544)<6||abs(x-605)<5)continue;
      bigTree(i%3?'oak':'detailed',x,z-3.74,12+i%4,i*.67);
      if(i%3===1)hedge(x,z-3.46,6.52,1.34,.72);
      if(i%4===2)lamp(x+2.4,z-3.2);
    }
  }
  for(const x of [474,605])paving([[x,-537.92],[x,-570]],3.81,0x9e978a);
  // 160722 21:40–24:30. Human-scale frontages opposite four east court gates.
  paving([[729,-278.6],[758,-278.6],[797,-278.6],[823,-279],[854,-279]],2.85,0x9e6152);
  for(const x of [737.5,758,777,796])paving([[x,-284.7],[x,-278.6],[x,-273.7]],2.42,0xafa895,.152);
  paving([[818,-334],[822,-315],[823,-279],[825,-257],[852,-246]],2.39,0x9c6656);
  for(let i=0;i<12;i++){
    const x=730+i*7.34;
    if([737.5,758,777,796].some(a=>abs(x-a)<2.55))continue;
    box(x,.102,-275.68,2.26,.14,2.14,stone);
    box(x,.165,-275.68,1.88,.051,1.86,0x544739);
    tree(x,-275.68,10+i%4,0,false,true,true);
    if(i%4===0)seat(x+2.61,-275.69);
  }
  for(let i=0;i<10;i++){
    const z=-327+i*8.45;
    if(abs(z+279)<5)continue;
    bigTree(i%2?'palmDetailedTall':'detailed',827.58,z,12+i%4,i*.83);
    hedge(827.58,z,1.67,5.1,.59);
    if(i%3===0)lamp(826,z+2);
  }
  for(const z of [-302,-263]){
    box(837,.07,z,9.47,.134,4,0xaaa18f);
    for(let j=0;j<8;j++)ebike(833.6+j*.96,z,1.47+rand(-.14,.14),pick(carPaint));
    wall(837,z,7.9,1.68);
  }
  // Aerial shows courts immediately west of the little track and a front garden.
  paving([[784,-533],[763,-551],[737,-553],[719,-550]],2.4,0xada390);
  paving([[773,-528],[766,-511],[769,-492],[774,-482]],2.32,0xb2a38c);
  for(const x of [729,749]){
    box(x,.06,-531,17,.19,30.2,0x926257,0,mat,false);
    box(x,.14,-531,14.04,.05,27.34,0x3e886e,0,mat,false);
    for(const s of sides){
      path(x+s*6.8,-544.53,x+s*6.8,-517.47,.071,ivory,.171,.01);
      const z=-531+s*13.51;
      path(x-6.8,z,x+6.8,z,.071,ivory,.172,.011);
      box(x,.16,z-s*2.81,4.63,.021,5.54,0xb9715b,0,mat,false);
      disk(x,1.814,z+s*.24,.071,3.28,0x3d6554);
      box(x,3.59,z-s*.31,1.83,1.13,.077,ivory);
      ring(x,3.17,z-s*.67,.229,.021,0xc54c2f,.229,0,TAU,14);
      wall(x,z+s*.24,.18,.18);
    }
    path(x-6.8,-531,x+6.8,-531,.071,ivory,.175,.012);
    ring(x,.172,-531,1.87,.055,ivory);
  }
  for(let j=0;j<9;j++){
    bigTree(j%2?'detailed':'plateau',715+6.1*j,-557+sin(j)*1.2,11+j%5,j);
    if(j%2===1)seat(718+j*6.08,-554.95);
  }
  for(let j=0;j<5;j++)tree(762.15,-544+j*6,10+j%4,0,true,true,true);
  paving([[731,-252],[747,-247],[766,-248],[803,-248],[824,-253]],2.8,0xa18c78);
  paving([[809,-278],[809,-249]],2.26,0xa06a52);
  paving([[751,-278],[751,-248]],2.26,0xa06a52);
  for(let j=0;j<8;j++){
    const x=757+j*6.48;
    tree(x,-244+sin(j),11+j%3,0,true,true,true);
    hedge(x,-244,4.07,1.4,.63);
    if(j%2===0)seat(x,-245.69);
  }
  for(let j=0;j<5;j++){
    const z=-318+j*7;
    tree(816.7,z,9+j%4,0,false,true,true);
    if(j%2)seat(817.5,z+1.5);
  }
  for(const [x,z] of [[487,-550],[568,-550],[625,-552],[490,-528],[629,-528]]){
    box(x,.078,z,8.42,.098,2.13,0xa0978d,0,mat,false);
    for(let i=-2;i<=2;i++)ebike(x+i*1.22,z,1.56+rand(-.3,.3),pick(carPaint));
    wall(x,z,6.1,1.89);
  }
  seed=keep;
}

;

'use strict';
// Independent west-side additions. All surfaces and props use the existing spatial batches.
function westThird(){
  const red=0xb06a59,edge=0xbdb4a0,white=0xe4dfc8,iron=0x283337;
  const slab=(x,z,w,d,c,y=.143)=>box(x,y*.5-.01,z,w,y+.02,d,c,0,mat,false);
  const trim=(x,z,w,d,c=edge,y=.158)=>box(x,y-.013,z,w,.026,d,c,0,mat,false);
  function strip(x,z,w,d){
    slab(x,z,w,d,red);
    for(const s of sides)trim(x,z+s*(d*.5-.08),w,.16);
    const n=Math.round(w/2.37);
    for(let i=1;i<n;i++)trim(x+w*(i/n-.5),z,.097,d-.32,edge,.154);
  }
  // Match the established avenue trunks, whitewash and moving leaf texture.
  function well(x,z,h,i){
    slab(x,z,1.28,1.22,edge,.198);
    trim(x,z,1.072,1.015,0x685443,.211);
    const prev=seed;seed=1911+abs(floor(x*432+z*23))+i;
    tree(x,z,h*.88,0,false,true,true);
    seed=prev;
  }
  // Use one collider per continuous parking row and shared wheel/box instances.
  // A 90-degree rotation switches the row from the gate apron to the west wall.
  function park(x,z,n,alongZ=false,ground=.143){
    const pitch=.848,w=n*pitch,ang=alongZ?0:PI/2;
    const colors=[0x336f82,0xdee0ce,0xeabc48,0x31394a,0x409daf,0x923a36,0x728082];
    for(const s of sides){
      if(alongZ)trim(x+s*.89,z,.056,w,white,ground+.011);
      else trim(x,z+s*.89,w,.056,white,ground+.011);
    }
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*pitch,a=ang+.11*sin(13*i+x),c=colors[(i+Math.floor(-x))%colors.length];
      const X=x+(alongZ?0:u),Z=z+(alongZ?u:0);
      const part=(t,p,y,l,h,b,k,r=0)=>instance(t,X+p*cos(a),ground+y,Z-p*sin(a),l,h,b,k,0,a,r,mat,false);
      for(const s of sides){
        part('bicycleWheel',s*.51,.255,.965,.965,.89,iron);
        part('box',s*.425,.407,.082,.467,.101,iron,s*.395);
      }
      part('box',-.275,.479,.501,.322,.28,c);
      part('box',-.312,.676,.595,.106,.304,iron);
      part('box',.04,.265,.663,.083,.276,c);
      part('box',.344,.646,.147,.767,.21,c,-.146);
      part('box',.335,1.032,.089,.066,.598,iron);
      part('box',.537,.75,.32,.178,.355,i%2?iron:c);
      shade(X,Z,1.36,1.49,.5,ground+.012);
    }
    wall(x,z,alongZ?1.54:w,alongZ?w:1.54);
  }

  // 107 01:12–01:22, 01 00:42–01:37. Keep both playing surfaces and all four gates open.
  for(const x of [-139.5,-68.5]){
    for(const s of sides){
      const face=-468+s*18.85,walk=face+s*1.89,road=-468+s*26;
      strip(x,walk,50,3.56);
      slab(x,(walk+road)*.5,4.43,abs(road-walk),0xb4ac9c,.134);
      for(const k of sides){
        slab(x+13.52*k,face+s*.049,22.54,.113,0x326251,.315);
        for(let j=0;j<3;j++)well(x+k*(5+j*8),face+s*.94,10.1+1.12*((j+k+s+5)%3),j+4*k+3*s);
      }
      strip(x,road+s*3.537,50.4,2.855);
    }
  }
  // Two outer parallel links, outside the long fence runs.
  for(const x of [-165.89,-95.23])slab(x,-468,2.69,44.88,0xa79a88,.135);
  park(-152.94,-438.15,7);
  park(-81.8,-497.95,6);
  for(let j=0;j<3;j++){
    const x=-56.85+.735*j;
    box(x,.61,-438.4,.647,.94,.713,[0x436753,0x36668a,0x626364][j],0,mat,false);
    box(x,1.104,-438.4,.71,.077,.761,iron,0,mat,false);
    box(x,.766,-438.776,.292,.182,.045,white,0,mat,false);
  }
  wall(-56.115,-438.4,2.21,.75);

  // 048–052. The existing cobalt path and both edging stones end at x=-175.448.
  slab(-174.345,-358.18,2.22,11.19,red);
  slab(-170.72,-347.609,9.485,9.982,0xc6b5a1,.155);
  slab(-172.19,-337.574,6.54,10.12,red);
  for(let k=0;k<8;k++)trim(-174.77+k*1.17,-347.609,.036,9.97,0x958f83,.166);
  park(-174.46,-357.84,9,true);
  park(-174.31,-337.82,8,true);
  slab(-167.58,-344.87,4.3,1.53,0xa56f60,.461);
  trim(-167.58,-344.87,4.01,1.31,0x624832,.471);
  wall(-167.58,-344.87,4.29,1.5);
  for(const s of sides)bigTree('palmDetailedTall',-167.58+s*1.214,-344.87,s<0?6.23:7.42,1.3*s);
  for(let i=-3;i<=3;i++)instance('rock',-167.58+i*.56,.685,-344.87,.786,.697,.83,i%2?0x67862f:0x49672a,0,i,0,mat,false);
  // Green sheet canopy visible above the AC corner in photos 050–051.
  for(const x of [-172.78,-169.26]){
    box(x,1.813,-351.16,.088,3.432,.088,0x9eaea9,0,mat,false);
    wall(x,-351.16,.1,.1);
    beam([x,3.48,-351.16],[x,3.881,-352.74],.091,0x526961,'box');
  }
  box(-171.02,3.486,-351.16,3.74,.123,.095,0x356357,0,mat,false);
  instance('box',-171.02,3.74,-351.951,3.82,.096,1.79,0x388d6b,.248,0,0,mat,false);
  for(let i=0;i<4;i++){
    const x=-172.31+i*.739,h=[.55,.37,.58,.44][i];
    box(x,.155+h/2,-352.15,.703,h,.592,0xbd895c,0,mat,false);
    trim(x,-352.15,.081,.59,0xe3c79a,.162+h);
  }
  wall(-171.202,-352.15,2.94,.604);
  // 039–047. Preserve the transverse route and leave the glass door steps unobstructed.
  trim(-142.2,-329.53,52.5,.224,0x595d58,.174);
  for(let i=0;i<66;i++)trim(-167.98+i*.789,-329.53,.034,.22,edge,.18);
  park(-161.34,-319.53,5,false,.155);
  park(-145.35,-319.54,5,false,.155);

  // 088–091, 104. Tree line on one side and the dorm service lane on the other.
  // Keep the north crossing at x=-148 and both south gate approaches free.
  park(-154.48,-385.99,8,false,.11);
  park(-136.63,-385.99,12,false,.11);

  // 160722 37:52–39:39. Continue the inset red walk west from the grandstand.
  // Retain the existing north-south path at x=-37 and the gate at x=-5.
  strip(-69.38,-386.107,60.96,3.31);
  strip(.194,-386.107,70.5,3.31);
  slab(-3.4,-399.39,63.23,3.06,0x797d78,.133);
  slab(-5,-393.56,2.674,16.75,0xc3b39b,.138);
  for(const x of [-20.62,11.73]){
    const w=x<0?26.83:30.87;
    slab(x,-394.35,w,5.83,0x738644,.122);
    for(const s of sides)trim(x,-394.35+s*2.9,w,.17,edge,.136);
  }
  [-31.1,-23.9,-17.2,-10.4,.83,8.07,15.7,23.51].forEach((x,i)=>{
    well(x,-395.6+(i%2)*.46,10.7+(i%3),i);
    for(let j=0;j<5;j++)instance('rock',x-1.35+j*.746,.428,-392.36,1.25,.813,1.19,j%3?0x53782f:0x75923a,0,i+j,0,mat,false);
  });
}

;

'use strict';
// 实拍索引见 分区核对/中区.json。沿用原场景的实例分组、树叶风场和静态碰撞。
function midThird(){
  const saved=seed;
  seed=202612203;
  // Ground at -.064. Narrow joints, mulch and kerbs sit on a continuous bed.
  function bed(x,z,w,d,top,color,angle=0){
    box(x,(top-.07)*.5,z,w,top+.07,d,color,angle,mat,false);
  }
  function pit(x,z,h){
    bed(x,z,2.03,2.17,.138,0x898576);
    bed(x,z,1.83,1.97,.146,0x665741);
    tree(x,z,h,0,false,true,true);
    for(let k=0;k<14;k++){
      const a=2.4*k,t=rand(.33,.9),u=x+t*cos(a),v=z+t*sin(a);
      instance('puff',u,.149,v,.14,.02,.076,pick([0x745432,0x8f893f,0xb0804f,0xad5972]),0,a,0,mat,false);
    }
  }
  function paving(x,z,w,d,vertical){
    const level=vertical ? .099 : .106;
    bed(x,z,w,d,level,0xb1afa5);
    const n=Math.ceil((vertical?d:w)/1.24);
    for(let i=1;i<n;i++){
      const u=(i/n-.5);
      box(x+(vertical?0:w*u),level,z+(vertical?d*u:0),vertical?w:.022,.006,vertical ? .022 : d,0x8c8981,0,mat,false);
    }
  }
  function shadeWalk(){
    // 142939 04:15–04:48. Keep the through routes and both rows of old benches.
    paving(324.19,-65.24,3.63,56.64,true);
    bed(314,-72.69,2.8,11.89,.105,0x975d4c);
    paving(324.19,-78.37,22.62,2.62,false);
    paving(330.72,-57.32,30.5,2.5,false);
    // Register walking links for the map and CampusNav, including the existing cross street.
    avenues.push([324.19,-36.92,324.19,-93.56,3.63],[314,-78.37,336,-78.37,2.62],
      [314,-57.32,346,-57.32,2.5],[314,-12,314,-78.37,2.8],
      [314,-67,330,-69,4.82],[330,-69,349,-69,4.82],[349,-69,369,-69,3.76]);
    // Footings for the six benches in district_artwalk, feet start at +0.080.
    for(const x of [327,340,355,366])bed(x,-65.91,2.25,.84,.084,0xaaa798);
    for(const z of [-28,-54])bed(317.27,z,.84,2.25,.084,0xaaa798);
    // Shade tree pits face the white edge of the crossing lane.
    for(const [x,z,h] of [[317.85,-63.64,10.6],[325.86,-64.64,11.3],[336.14,-65.48,10.6],
        [319.45,-71.41,12.7],[328.05,-72.42,10.7],[342.36,-72.5,12.1],
        [321.64,-46.24,11.5],[326.82,-83.17,11.2]])pit(x,z,h);
    for(const [x,z,h] of [[318,-40,10],[319.77,-51.6,12],[327.87,-52.95,11],
        [337.82,-54.11,12],[328.24,-42,11],[317.7,-84.11,12],[321.92,-89.6,11.7],
        [338.9,-81.5,11],[347.73,-86,12.9],[333.73,-89.82,11.3],
        [355.42,-61.71,11.6],[360.66,-64.85,11.2],[363.26,-55.14,11.8]]){
      bed(x,z,1.21,1.32,.029,0x756849);
      tree(x,z,h,0,true,true,true);
    }
    // Low hedge follows the existing brick walk. Break at cross paths and seat.
    for(const [z,d] of [[-44.76,10.43],[-60.82,4.11],[-25.32,9.97]]){
      bed(315.94,z,.82,d,.112,0x685d4a);
      hedge(315.94,z,.59,d,.58);
    }
    for(const [x,z] of [[325.86,-64.64],[336.14,-65.48],[342.36,-72.5]]){
      const side=z<-69?1:-1;
      for(let i=0;i<34;i++){
        const u=x+rand(-1.84,1.84),v=z+side*rand(1.46,2.22);
        instance('puff',u,.125,v,.086,.023,.055,pick([0xc67091,0xb64b7c,0x915237,0xc78856]),0,rand(-PI,PI),0,mat,false);
      }
    }
  }
  function artFork(){
    // Local axes of _hd_repair. Keep u=0, both turns, sign face and stair clear.
    const at=(u,v)=>[364.335-.85252452*u-.52268723*v,-6.315+.52268723*u-.85252452*v];
    bed(...at(10.9,8.52),10.9,3.92,.042,0x888884,.55);
    // Along the plinth and to one side of the red arrow. Do not cover the old path.
    for(const [u,v,c] of [[11.79,8.46,0x242630],[17.58,9.53,0xd5d6d2],[12.77,12.24,0x505057]]){
      const [x,z]=at(u,v);
      bed(x,z,2.31,5.38,.082,0x767571,.55-PI/2);
      streetCar(x,z,.55-PI/2,c);
    }
  }
  function liru(){
    // 142939 06:37. First two objects live in _hd_liru. The strip encloses all six.
    bed(304.9,-189.77,2.4,11.78,.154,0x76883f);
    bed(306.09,-189.77,.092,11.82,.16,0xb2ad9f);
    for(let k=0;k<6;k++){
      const x=305.344,z=-193.783+1.633*k;
      if(k>=2){
        disk(x,.596,z,.148,.914,0xb52425);
        disk(x,1.056,z,.211,.193,0x991912);
        beam([x,.75,z-.269],[x,.75,z+.269],.244,0xaf3024);
      }
      disk(x,1.167,z,.078,.065,0x483d35);
      disk(x,1.205,z,.105,.02,0x4b3c32);
      wall(x,z,.325,.434);
      for(let j=0;j<12;j++){
        const u=x-rand(-.57,1.58),v=z+rand(-.79,.79);
        instance('tile',u,.178,v,.59,.432,1,pick(shrubs),-.56,j*2.38,.2,sprays[0],false);
      }
    }
  }
  function psychology(){
    // 118 & 补01. Bay ends face one another. Keep the axis between cones free.
    for(const side of sides){
      bed(156.5+side*17.55,-103.58,18.81,11.19,.081,0x777773);
      const x=156.5+side*12.16;
      for(let i=0;i<2;i++){
        streetCar(x,-107.19+i*2.73,-side*PI/2,
          side<0?[0x222931,0x3a4045][i]:[0x363e46,0xf1f1ec][i]);
      }
      for(let i=0;i<3;i++)
        box(x,.085,-108.57+i*2.73,4.96,.012,.071,0xccc9b4,0,mat,false);
      pit(156.5+side*22.02,-103.84,10.92);
      hedge(156.5+side*23.26,-104.44,1.13,5.48,.66);
    }
    ebike(151.17,-97.68,-.06,0xb8768a);
    wall(151.17,-97.68,1.46,.48);
  }
  try{
    shadeWalk();
    artFork();
    liru();
    psychology();
  }finally{
    seed=saved;
  }
}

;

'use strict';
// 105 定位。107 航拍补大尺度布局，160722 只提供近景材质和种植形态。
// 复用当前批次、风材质和碰撞表。这里没有每帧逻辑、独立贴图或外部请求。
function eastThird(){
  const before=seed;seed=107214;
  const stoneEdge=0x958f82,slab=0xc4bdae;
  // 3 m 支路没有加入主车道表，植树时也须留出净宽。
  const lanes=[];
  for(const [w,points] of geo.roads){
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[X,Z]=points[j];
      if(max(x,X)<680||min(z,Z)>-319||max(z,Z)<-525)continue;
      lanes.push([x,z,X-x,Z-z,w/2]);
    }
  }
  function clear(x,z,gap=.6){
    return !inHouse(x,z,gap)&&!onWater(x,z)&&
      !solids.some(([l,n,r,s])=>x>l-gap&&x<r+gap&&z>n-gap&&z<s+gap)&&
      !lanes.some(([u,v,dx,dz,r])=>{
        const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1));
        return (x-u-dx*t)**2+(z-v-dz*t)**2<(r+gap)**2;
      });
  }
  // Use the existing wind-driven leaf cards in the residential streets. Keep the palm silhouette.
  function grove(x,z,h,name='oak',near=false){
    if(!clear(x,z))return;
    if(name.startsWith('palm')){bigTree(name,x,z,h,rand(0,TAU));return}
    const prev=seed;seed=1+abs(floor(x*187+z*179));
    tree(x,z,h*.91,0,!near,true,true);
    seed=prev;
  }
  function walk(x,z,X,Z,w,c=slab,y=.112,joints=0){
    path(x,z,X,Z,w+.32,stoneEdge,y-.012,.082);
    path(x,z,X,Z,w,c,y,.074);
    if(!joints)return;
    const n=hypot(X-x,Z-z),angle=Math.atan2(X-x,Z-z);
    for(let j=joints;j<n-.2;j+=joints){
      box(mix(x,X,j/n),y+.002,mix(z,Z,j/n),w,.006,.035,0x8c887d,angle,mat,false);
    }
  }
  // 修剪矮篱划出草地边界，中间留出主路及支路，不做横跨步道的整圈碰撞。
  function border(x,z,X,Z,w=.74,h=.58){
    const len=hypot(X-x,Z-z),angle=Math.atan2(X-x,Z-z);
    box((x+X)/2,h*.48,(z+Z)/2,w,h*.91,len,0x435a2b,angle,mat,false);
    for(let i=.4;i<len;i+=.91){
      const u=mix(x,X,i/len),v=mix(z,Z,i/len);
      instance('tile',u,h*.91,v,1.5,w*1.69,1,pick(shrubs),-1.22+rand(-.4,.4),angle+.95,rand(-.4,.4),sprays[0],false);
    }
  }

  // 107 03:57，附小。入口与教学楼之间是草地和浅色直道，右手弧楼、北侧小操场已建。
  // 105 的轴线为斜向，不能沿世界坐标的正北方向穿过偏西的绿地。
  const rot=2.79,st=sin(rot),ct=cos(rot);
  const at=(u,v)=>[727+u*ct+v*st,-403.41-u*st+v*ct];
  const strip=(u,v,U,V,w,c,y,j)=>walk(...at(u,v),...at(U,V),w,c,y,j);
  strip(0,0,0,53.8,5.45,0xcfc7b6,.113,2.32);
  strip(-16,49,16,49,6.1,0xbfb8a8,.119,2.5);
  strip(-34,31,31,31,2.18,0xaa9b87,.106);
  walk(706,-419,...at(31,31),2.15,0xaa9b87,.103);
  walk(...at(-34,31),783,-417,2.12,0xaa9b87,.104);
  walk(783,-417,799,-427.96,2.12,0xaa9b87,.11);
  for(const s of sides){
    strip(19*s,10,19*s,49,1.65,0xb7ac96,.108);
    for(const v of [10,29,34,44])border(...at(4*s,v),...at(17.6*s,v));
    for(const v of [12,22,36])border(...at(17.6*s,v),...at(17.6*s,v+6.4),.71,.64);
    for(let j=0;j<4;j++){
      grove(...at(s*(6.1+j*3.48),6+rand(-1.2,1.2)),9.2+j%3*1.39,'palmDetailedTall');
    }
    for(const v of [13,24,35,44])grove(...at(22*s,v),rand(9.1,12.6),'detailed',true);
    grove(...at(13.1*s,39.2),8.6,'plateau');
    for(const v of [16,39]){
      const [x,z]=at(3.69*s,v);if(clear(x,z)){lamp(x,z);wall(x,z,.19,.19)}
    }
  }
  // 107 03:27–03:37。湖东停车场已有三排，第四排位于行道树下，南北两端保持通车。
  box(842,.04,-362,16.22,.099,49.52,0x97948a,0,mat,false);
  for(let j=0;j<=16;j++){
    const z=-383.51+j*2.66;
    path(839.41,z,844.6,z,.093,ivory,.104,.021);
    if(j<16 && ![2,6,9,13].includes(j)){
      const b=z+1.33;
      // 与旧停车场一致的轮廓，在步道一侧复用玻璃、车身与轮胎实例。
      const turn=j%3===0?-PI/2:PI/2;
      const color=pick(carPaint);
      for(const [id,c,m] of [['shell',color,paint],['glazed',0x253743,windscreen],['roof',color,paint]]){
        instance(id,842,.087,b,1,1,1,c,0,turn,0,m,true);
      }
      for(const s of sides){
        for(const t of sides)instance('tire',842+s*1.428,.422,b+t*.893,1.63,1,1,0x20201d,0,turn,0,mat,false);
        box(842+2.278*s,.77,b, .056,.131,1.56,s*turn>0?0xdddcca:0x963429,0,mat,false);
      }
      wall(842,b,4.46,1.84);shade(842,b,6.45,3.03,.42,.119);
    }
  }
  walk(848,-386,848,-337.5,2.03,0xa79f8e,.12,2.48);
  for(const z of [-385.7,-362.4,-339.1])walk(847.94,z,852.91,z,1.92,0xa79f8e,.113);
  for(let j=0;j<7;j++){
    const z=-382.2+6.68*j;
    const x=845.92;
    box(x,.08,z,1.49,.131,1.62,0xc8c1b0,0,mat,false);
    box(x,.13,z,1.23,.051,1.37,0x574e3b,0,mat,false);
    grove(x,z,rand(10.7,13.8),'oak',true);
    grove(802.36,z,rand(8.8,11.7),'plateau');
  }
  for(let j=0;j<7;j++)path(854.11,-343.46+j*.65,859,-343.46+j*.65,.352,ivory,.093,.024);
  // 组团、楼间路与出入口复用 district_aerial._south_staff_housing 的坐标。
  const rowCenters=[885.11,932.48,981.81];
  for(let j=0;j<4;j++){
    const z=-416.5+j*22.05;
    for(const x of rowCenters){
      for(let k=0;k<4;k++){
        const u=x-15.8+k*9.7;
        grove(u,z+7.69,rand(8.3,11.2),k%2?'oak':'plateau');
        if(j<3 && k!==0)grove(u+3.72,z+13.91,rand(7.2,10.6),'oak');
      }
      for(const dx of [-12.41,-2.56,14.27])border(x+dx-2.72,z+7.7,x+dx+2.72,z+7.7,.68,.47);
      walk(x+6.94,z+6.36,x+6.94,z+8.67,2.23,0xb8ae9c,.126);
    }
    grove(862.17,z,11+j*.42,'palmDetailedTall');
    grove(862.17,z+5.21,10.61+j*.39,'palmDetailedTall');
  }

  // 107 03:27、160722 25:48–26:17。原有 lakes() 已铺岸石与临水篱。
  // 仅完善其外侧步道和柳树，避让原先 z=-334.56 的树列。
  const bank=x=>-333.86-(x-691.88)*10.98/108.18;
  const foot=x=>min(-336.13,bank(x)+4.72);
  walk(713,-333.02,732.1,-333.04,2.12,0xb9b2a5,.109,1.88);
  walk(732.1,-333.04,736,foot(736),2.12,0xb9b2a5,.112,1.88);
  walk(736,foot(736),761,foot(761),2.12,0xb9b2a5,.115,1.88);
  walk(761,foot(761),800,foot(800),2.12,0xb9b2a5,.112,1.88);
  walk(800,foot(800),818,-334.12,2.12,0xb9b2a5,.109,1.88);
  for(const x of [743,775,799])walk(x,foot(x),x,-328.82-(x-705.61)*.036-3.32,2.01,0xb9b2a5,.106);
  for(const x of [719,726,743,754,766,780,792]){
    const z=bank(x)+(x===743?1.55:2.45);
    if(!clear(x,z))continue;
    const lean=rand(-.35,.35);
    const trunk=[x+lean,3.7,z-.36];
    beam([x,0,z],trunk,.49,0x544638);
    beam([x,.03,z],[x+lean*.31,1.16,z-.11],.512,0xe3dfd5);
    wall(x,z,.47,.47);shade(x,z,7.12,5.64,.42,.149);
    for(let k=0;k<7;k++){
      const a=k*2.4+x,r=rand(1.46,3.37),y=rand(5.2,7.8);
      const u=trunk[0]+r*cos(a),v=trunk[2]+r*sin(a);
      beam(trunk,[u,y,v],.17,0x5b4d3a);
      instance('tile',u,y,v,4.3,3.68,1,pick(foliage),-.93,a,0,sprays[0],false);
      for(let j=-1;j<=1;j++){
        const f=a+j*.29,l=rand(2.48,3.97);
        instance('tile',u+.77*cos(f),y-l*.32,v+.77*sin(f),1.53,l,1,
          pick([0x546d30,0x73883d,0x647d35]),.088,f,.12*j,sprays[0],false);
      }
    }
  }
  // 105 教工生活区，保留图上环形支路与东西开口，草地中心可自由穿行。
  for(const [x,z] of [[912,-447],[919,-452],[914,-459],[910,-471],[914,-483],[914,-495],
      [922,-501],[931,-498],[940,-503],[953,-503],[925,-486],[933,-489],[945,-481],
      [950,-469],[948,-458],[946,-447],[920,-476],[927,-455]]){
    grove(x,z,rand(8.86,12.52),x%2?'detailed':'oak');
  }
  for(let i=0;i<9;i++){
    const a=i*TAU/9,x=932+cos(a)*4.45,z=-469+sin(a)*4.43;
    if(clear(x,z,1.05))hedge(x,z,1.72,1.29,.68);
  }

  // 105 校医院西南的单独球场、107 04:21–04:28 俱乐部后场。
  // 夹在现有公告窗和施工围板之间，东侧仍留车道，勿覆盖另一组东湖网球场。
  const bx=680.1,bz=-249.57,clay=0xae5850,white=0xe5e3cd,steel=0x356574;
  box(bx,.049,bz,17.2,.154,32.12,clay,0,mat,false);
  box(bx,.117,bz,15.32,.044,28.31,0x47836c,0,mat,false);
  const line=(u,v,U,V)=>path(bx+u,bz+v,bx+U,bz+V,.073,white,.156,.018);
  line(-7.5,0,7.5,0);
  disk(bx,.137,bz,1.8,.021,clay);
  ring(bx,.154,bz,1.8,.05,white,1.8,0,TAU,32);
  for(const s of sides){
    line(7.5*s,-14,7.5*s,14);line(-7.5,14*s,7.5,14*s);
    box(bx,.135,bz+11.1*s,4.88,.026,5.8,clay,0,mat,false);
    line(-2.45,8.2*s,2.45,8.2*s);
    for(const t of sides)line(2.45*t,14*s,2.45*t,8.2*s);
    ring(bx,.156,bz+8.2*s,1.8,.047,white,1.8,PI*(s>0),PI*(1+(s>0)),18);
    ring(bx,.155,bz+12.43*s,6.67,.05,white,6.67,PI*(s>0),PI*(1+(s>0)),28);
    for(const t of sides)line(6.67*t,12.43*s,6.67*t,14*s);
    const board=bz+12.81*s,post=bz+15.32*s,hoop=board-.411*s;
    box(bx,.279,post,1.1,.316,1.26,steel);
    disk(bx,1.94,post,.127,3.72,steel);
    box(bx,3.63,(post+board)/2,.169,.16,2.61,steel);
    beam([bx,1.89,post],[bx,3.55,board],.136,steel);
    box(bx,3.46,board,1.83,1.14,.1,0xe2e5d7);
    box(bx,3.08,board-s*.12,.127,.088,.284,steel);
    ring(bx,3.08,hoop,.235,.031,0xbc472d,.235,0,TAU,14);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      beam([bx+.23*cos(a),3.08,hoop+.23*sin(a)],[bx+.137*cos(a+.29),2.72,hoop+.137*sin(a+.29)],.016,white);
    }
    ring(bx,2.72,hoop,.137,.014,white,.137,.29,TAU+.29,8);
    wall(bx,post,1.1,1.26);
  }
  walk(691,-266,691,-232.4,2.51,0xb3a899,.105,2.11);
  walk(661.8,-244,671.5,-244,2.32,0xae9e88,.11);
  seed=before;
}

;

'use strict';
// Video 142939. Distances follow the existing building plan, not a survey.
// Use the shared batches, walking graph, breeze, roof grid and vehicle geometry.
function mainFourth(){
  const old=seed;seed=14293904;
  const stone=0xb6b4a9,iv=0xe6e4d8,edge=0x97958c,brick=0x995f51,grass=0x76964b;
  function pave(x,z,w,d,c=stone,y=.118){
    box(x,y*.5-.035,z,w,y+.07,d,c,0,mat,false);
  }
  function line(x,z,u,v,w,c=iv,y=.148){
    path(x,z,u,v,w,c,y,.023);
  }
  function lane(x,z,u,v,w,tone=0x797c7e,y=.086){
    const length=hypot(u-x,v-z);
    box((x+u)/2,y*.5-.01,(z+v)/2,w,y+.02,length+.11,tone,Math.atan2(u-x,v-z),asphalt,false);
    avenues.push([x,z,u,v,w]);
  }
  function row(x,z,n,alongZ=false){
    for(let i=0;i<n;i++){
      const a=(i-(n-1)*.5)*.89;
      ebike(x+(alongZ?0:a),z+(alongZ?a:0),(alongZ ? .09:1.47)+rand(-.12,.12),
        [0x2281b8,0xf0bc2d,0x234551,0x25abc1,0xe4dfc4][i%5]);
    }
    wall(x,z,alongZ?1.68:.89*n,alongZ?.89*n:1.68);
  }
  function park(x,z,yaw,c){
    const sx=abs(sin(yaw)),cz=abs(cos(yaw));
    const w=2.11*cz+4.82*sx,d=2.11*sx+4.82*cz;
    if(inHouse(x,z,.65)||solids.some(([l,n,r,s])=>x+w/2>l&&x-w/2<r&&z+d/2>n&&z-d/2<s))return;
    pave(x,z,w+.22,d+.24,0x81817e,.085);
    streetCar(x,z,yaw,c);
  }
  function facadeRoof(x,z,w,d,h){
    registerRoofs([x-w/2,h,z-d/2,x+w/2,h,z-d/2,x+w/2,h,z+d/2]);
  }
  // 00:03–00:27. Fenced blue information frame, brick paving and planting bed.
  function westApproach(){
    pave(105.24,-34,2.55,19.7,0x768f51,.119);
    pave(107.73,-33.86,2.4,20.11,brick,.162);
    for(let i=0;i<22;i++)line(106.54,-43.8+i*.93,108.91,-43.8+i*.93,.028,edge,.166);
    for(let j=0;j<6;j++){
      const z=-42.23+3.04*j;
      box(104.12,1.01,z,.077,1.98,.095,0x214e7a);
      for(let k=0;k<12;k++)box(104.12,.92,z+.255*k,.038,1.53,.033,0x4c7695);
      for(const y of [.25,1.52])box(104.12,y,z+1.52,.078,.055,3.1,0x285b85);
    }
    wall(104.12,-33.1,.14,18.36);
    for(const z of [-38.81,-32.12])box(104.18,1.307,z,.124,2.626,.135,0x296494);
    box(104.18,2.473,-35.46,.37,.476,6.89,0x286595);
    sign('学一分安全知识 多一分平安保障',104.374,2.476,-35.46,6.36,.329,'#eff7f4','Microsoft YaHei',PI/2);
    for(const z of [-40.1,-32.45,-26.54])hedge(105.17,z,1,1.44,.65);
    for(const z of [-40.5,-32.5,-24.6,-16.6])line(115,z,115,z+3.13,.128,0xdeac4c,.136);
    // 14:48–15:24. Alternate dark cars with bikes. Keep the turn at z=-49.7 clear.
    for(let i=0;i<2;i++)park(111.05,-30.2+i*6.54,.012,[0xf3f1e5,0x22364b,0x9b3034][i]);
    row(111.26,-53.5,4,true);
    row(111.27,-62.5,4,true);
    row(111.27,-71.5,4,true);
  }
  // 01:13–02:31. Hotel bike row, low building forecourt and the geology corner.
  function hotel(){
    pave(150.51,8.66,10,3.42,stone,.13);
    row(150.51,8.66,9);
    pave(215.03,8.67,20.7,11.48,0xa8a592,.096);
    pave(214.52,12.74,19,2.48,grass,.114);
    for(let i=0;i<5;i++)line(207.23+2.86*i,5.45,207.23+2.86*i,10.91,.082,iv,.108);
    park(208.68,8.14,.02,0xb2bac1);park(211.53,8.14,-.018,0x34383e);
    park(217.25,8.14,PI,0xe5e2d9);
    for(const x of [206.2,214,223])tree(x,12.18,10+rand(),0,false,true,true);
    hedge(214.52,13.27,13.67,1.09,.81);
    pave(256.04,2.34,5.3,2.25,0xaa9582,.147);
    row(256.04,2.37,5);
    pave(280.12,7.24,9.2,2.62,stone,.123);
    row(280.1,7.24,9);
    for(const x of [301.86,307.33])park(x,4.38,.02,x<304?0x68383b:0xd8dae0);
    // The side of the equipment room has a continuous tiled strip at 03:14–03:56.
    pave(350.17,-43.65,1.15,6.67,edge,.122);
    pave(355.49,-39.91,9.71,.92,stone,.134);
    for(let j=0;j<9;j++)line(349.65,-46.76+j*.73,350.69,-46.76+j*.73,.031,0x656354,.13);
    for(let j=0;j<11;j++)line(350.83+j*.871,-40.24,350.83+j*.871,-39.49,.027,edge,.144);
  }
  // 04:45–05:20 and 13:45. The portal appears directly opposite the glazed tower.
  // Preserve the old southern entrance and its album slot. Model the visible north face only.
  function museum(){
    pave(308.69,-76.98,4.58,25.23,stone,.114);
    pave(313.99,-85.56,2.78,14.84,brick,.146);
    pave(295.32,-93.04,40.16,2.12,brick,.152);
    for(let j=0;j<31;j++)line(278.88+j*1.19,-93.98,278.88+j*1.19,-92.05,.069,edge,.159);
    for(const x of [284.58,296.37,304.52])hedge(x,-91.97,x>303?5.67:7.48,.73,.77);
    for(const z of [-72.86,-83.66])hedge(311.65,z,.65,7.98,.66);
    for(const x of [289.77,300.67])tree(x,-91.49,9.5,0,false,true,true);
    avenues.push([314,-78.37,314,-93.04,2.78],[314,-93.04,271,-93.04,2.12]);
    for(const [x,c] of [[283.81,0xdee0de],[294.39,0x282c30],[304.03,0x9da7aa]])park(x,-90.1,PI*.5,c);
    const x=271,z=-88.6;
    pave(x,z-2.96,21.13,6.02,stone,.134);
    for(let i=-10;i<=10;i++)line(x+i*.96,z-.16,x+i*.96,z-5.89,.021,edge,.138);
    for(let i=0;i<6;i++)line(x-10.51,z-i*.945,x+10.51,z-i*.945,.018,edge,.14);
    for(let k=0;k<12;k++)box(x+rand(-9.7,9.7),.138,z-rand(2.31,5.52),.36,.014,.33,0x747570,0,mat,false);
    // Door recess and transom project just past the old generic window mullions.
    box(x,1.97,z-.089,16.49,3.94,.69,0x59463d);
    wall(x,z-.083,16.49,.69);
    for(let j=-2.5;j<3;j++){
      const u=x+j*1.04;
      box(u,1.89,z-.478,1.018,3.5,.157,0x502b21);
      box(u,2.48,z-.56,.827,1.77,.069,0x172033,0,glass);
      box(u,2.89,z-.61,.85,.069,.056,0x4c312a);
      box(u+.32,1.56,z-.61,.043,.821,.048,0xc2b3a2);
    }
    for(const s of sides)for(const d of [3.46,5.9,7.95]){
      box(x+s*d,1.907,z-1.84,.661,3.81,.792,iv);
      box(x+s*d,.267,z-1.84,.71,.44,.841,0xa39a8d);
      wall(x+s*d,z-1.84,.71,.841);
    }
    box(x,4.337,z-1.12,17.15,1.269,2.84,iv);
    box(x,4.996,z-1.12,17.36,.09,2.937,0xaca89b);
    facadeRoof(x,z-1.12,17.36,2.937,5.043);
    sign('馆博文史校',x,4.4,z-2.563,4.58,.834,'#443330','KaiTi',PI);
    box(x-8.72,1.463,z-3.19,1.367,2.89,.416,0x842463);
    wall(x-8.72,z-3.19,1.367,.416);
    hedge(x-11.56,z-3.27,3.75,1.26,.81);
    blueLamp(x-10.35,z-4.37,PI);
    // The street-facing windows have white frames and split lights above the plaque.
    for(const h of [6.323,9.453,12.587]){
      box(x,h,z-.037,24.7,3.178,.484,0xdbd9cc);
      for(let k=-5;k<=5;k++){
        const u=x+k*2.218;
        box(u,h,z-.295,1.927,2.29,.11,0x334759,0,glass);
        for(const s of [-1,0,1])box(u+s*.951,h,z-.362,.077,2.35,.074,iv);
        for(const dy of [-1.157,.5,1.157])box(u,h+dy,z-.366,1.97,.069,.073,iv);
      }
    }
  }
  function liru(){
    // 05:25–06:16. Curved planting beds stop at the pedestrian axis.
    pave(254.08,-117.93,5.8,12.58,0xabaa9c,.157);
    for(let k=0;k<11;k++)line(251.2,-123.78+k*1.1,256.97,-123.78+k*1.1,.033,edge,.165);
    line(255.14,-116.37,255.14,-130.06,.102,0xf2c950,.171);
    line(255.14,-130.06,271.5,-130.06,.102,0xf2c950,.172);
    for(const x of [236.62,273.2,284.81]){
      pave(x,-123,9.87,6.91,0x889350,.151);
      supportedTree(x,-122.55,6.82);
      disk(x+2.77,.342,-124.2,.046,.65,0x2f3430);
      disk(x+2.77,.693,-124.2,.159,.074,0x463d30);
    }
    // 06:20–07:51, return from 12:41. Tree stakes, narrow footway and open grass.
    for(const [x,z] of [[291.47,-128.7],[302.34,-114.7],[314,-117.72],[314.56,-139.4],[316.24,-148.41],[318.17,-155.87]])supportedTree(x,z,7.3);
    for(const x of [246.72,258,268.93,280,292.58,301.91,314.7]){
      pave(x,-106.25,1.87,1.88,0x676247,.12);
      tree(x,-106.25,10.7+rand(0,1.77),0,false,true,true);
    }
    line(330.15,-107.79,242.7,-107.51,3.18,0xb4afa5,.114);
    for(let j=0;j<69;j++){
      const x=244+j*1.244;
      line(x,-109.09-.0032*(x-244),x,-105.92-.0032*(x-244),.023,0x888679,.12);
    }
    avenues.push([330,-107.8,243,-107.51,3.18]);
    pave(313.6,-137.47,4.81,46.1,grass,.089);
    pave(309.92,-141.19,2.46,54.8,0xb6b3a7,.119);
    for(let i=0;i<43;i++)line(308.71,-167.92+i*1.26,311.14,-167.92+i*1.26,.026,edge,.126);
    for(const z of [-162,-153.5,-145,-137,-127,-119]){
      pave(311.64,z,1.61,1.61,0x6d7851,.123);
      tree(311.64,z,11.77+rand(),0,false,true,true);
    }
    pave(302.88,-191.03,4.41,16.26,grass,.138);
    pave(303.95,-214.68,4.88,23.78,grass,.153);
    for(const z of [-204,-210.3,-217.31,-225])tree(304.92,z,10.07+rand(),0,false,true,true);
    for(const x of [281,293.52]){
      pave(x,-235.86,8.52,2.27,grass,.143);
      supportedTree(x+1.77,-235.83,5.65,true);
    }
    for(const [x,z] of [[312.47,-252.67],[316.18,-251.94],[314.32,-250.66]]){
      pave(x,z,3.93,2.27,grass,.118);
      hedge(x,z,3.52,1.89,.52);
    }
    tree(315.12,-251.7,11.74,0,false,true,true);
    // 07:05, 09:13 and 10:12. A lamp and two side bays face the low wing.
    lane(321.78,-156.5,412.38,-164.73,4.62,0x85888a,.087);
    pave(325.16,-168.24,5.12,18.87,0xafa99c,.109);
    for(let j=0;j<14;j++)line(322.68,-159.39-j*1.32,327.61,-159.39-j*1.32,.025,edge,.114);
    park(326.18,-168.49,.018,0x30333a);
    park(326.18,-162.54,.044,0x434b5c);
    blueLamp(323.4,-165.68,-1.36);
    for(const x of [337,345.53,356.46,372.11,383.7,395.19])tree(x,-152.41-(x-322)*.089,11.64+rand(-1,1),0,false,true,true);
    hedge(319.73,-255.74,6.91,2.44,.52);
    hedge(315.37,-254.63,2.89,1.78,.61);
  }

  // 10:45–11:57. The crosswalk and service-lane fences exist. Rejoin the gap at grade.
  function residence(){
    lane(489.72,-208,493.03,-188,7.35,0x7f8387,.095);
    lane(493.03,-188,493.69,-166.71,7.5,0x7f8387,.09);
    lane(493.57,-177.47,502.05,-177.36,4.43,0x818789,.093);
    lane(494.24,-167.42,411.97,-162.33,6.39,0x818789,.091);
    line(493.76,-163.93,417.61,-159.36,1.16,stone,.093);
    // Keep the walk entirely clear of the old mass at x 441..487, z >= -163.09.
    for(let j=0;j<7;j++)line(481.72,-169.36+j*.846,485.17,-169.55+j*.846,.413,iv,.114);
    for(let j=0;j<15;j++)line(489.59+j*.462,-189.68,490.05+j*.462,-189.76,.204,j%2?0xd6ae4d:0x34363b,.126);
    // White car on the dorm side. The western curb carries the return parking row.
    park(494.23,-193.22,.06,0xe9e5dc);
    park(490.76,-182.42,.04,0xb3babd);
    park(490.86,-174,-.09,0x242637);
    for(const x of [454.25,461.43,468.25,475.6])park(x,-169.02+(483-x)*.061,1.63,x>472?0xd3d7d1:0x344044);
    for(const [x,z] of [[485,-208.5],[484.95,-201],[486.11,-194],[487.6,-185.4],
        [486.87,-174.56],[478.34,-172.95],[470.7,-172.68],[460.81,-171.94],[450.3,-171.13],
        [438.86,-170.46],[428.72,-169.94],[498.18,-182.78],[498.76,-173.02],[498.02,-165.87]]){
      pave(x,z,2.16,2.1,0x796854,.122);
      tree(x,z,12.46+rand(-1,1.88),0,false,true,true);
      for(let k=0;k<6;k++){
        const a=k*1.047;
        beam([x,.54,z],[x+.73*cos(a),.13,z+.74*sin(a)],.115,0x66503b);
      }
    }
    for(const z of [-182.53,-171.94]){
      pave(499.71,z,4.48,4.85,brick,.123);
      hedge(500.8,z,1.28,4.41,.89);
    }
    blueLamp(486.07,-171.74,.22);
    blueLamp(497.26,-189.89,1.61);
  }

  // 12:02–12:54. Carry the road beyond the turn at the memorial garden.
  function southReturn(){
    lane(415.96,-111.76,330,-110.39,5.78,0x71787e,.093);
    for(let j=0;j<14;j++)line(333.35+j*5.87,-110.46-j*.094,335.52+j*5.87,-110.5-j*.094,.103,0xe6b960,.113);
    line(414.41,-116.93,331.7,-115.64,3.35,stone,.117);
    for(let j=0;j<77;j++){
      const x=332.4+j*1.064,z=-115.64-j*.0167;
      line(x,z-1.68,x,z+1.68,.025,edge,.123);
    }
    for(const x of [335,344.11,352.6,399.75,407.88])tree(x,-114.21,12.8,0,false,true,true);
    for(const x of [359.11,367.7,375.93,385.65,394.31]){
      const z=-114.43;
      pave(x,z,1.53,1.55,0x756154,.135);
      const h=9.74+rand(0,1.9);
      beam([x,0,z],[x,5.33,z],.54,0x534332);
      beam([x,0,z],[x,1.32,z],.551,0xe0ddce);
      wall(x,z,.535,.535);
      for(let j=0;j<8;j++){
        const a=j*2.4+x,r=rand(1.82,3.72),y=h*(.66+.038*j),u=x+r*cos(a),v=z+r*sin(a);
        beam([x,3.62+j*.19,z],[u,y,v],.149,0x5d4a3f,'cone');
        for(let k=0;k<8;k++){
          const t=a+k*2.4;
          instance('tile',u+.7*cos(t),y+rand(-.84,.84),v+.7*sin(t),3.46,3.09,1,pick(foliage),rand(-1.18,1.18),t,rand(-.59,.59),sprays[0],false);
        }
      }
    }
    park(348.44,-106.41,PI/2,0x454b57);
    park(357.67,-106.41,PI/2,0xc1c7cc);
    row(365.78,-106.32,5);
  }
  try{westApproach();hotel();museum();liru();residence();southReturn()}finally{seed=old}
}


;

'use strict';
// 160722 follows one continuous walk. Coordinates use the same ground and wall
// conventions as the existing street, third-round lake and residence passes.
function longFourth(){
  const saved=seed;seed=16072204;
  const grey=0xb3ad9c,red=0xa56555,kerb=0xbdb59e,dirt=0x75654d;
  const paints=[0xe5e5da,0x2f353e,0xc5c9cd,0x4a5866,0xdfddd6,0x455875,0x933f36];
  const scooters=[0x346783,0xead2b5,0xe0b940,0x4c4445,0x318b92,0xaa5354];
  function free(x,z,w=.55,d=w){
    return !inHouse(x,z,min(w,d))&&!onWater(x,z)&&
      !solids.some(([l,n,r,s])=>x>l-w&&x<r+w&&z>n-d&&z<s+d);
  }
  function paving(x,z,X,Z,w,color=red,top=.113,step=2.03){
    const length=hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z);
    path(x,z,X,Z,w+.27,kerb,top-.012,top+.066);
    path(x,z,X,Z,w,color,top,.061);
    if(step)for(let j=step;j<length-.19;j+=step)
      box(mix(x,X,j/length),top,mix(z,Z,j/length),w,.006,.031,0x817c70,a,mat,false);
  }
  function planter(x,z,h,full=false,style=0,well=false){
    if(!free(x,z,.78))return;
    if(well){
      box(x,.031,z,1.57,.207,1.57,kerb,0,mat,false);
      box(x,.136,z,1.36,.026,1.36,dirt,0,mat,false);
    }
    tree(x,z,h,style,!full,true,true);
  }
  function cover(x,z,X,Z,w=.84,h=.6){
    const a=Math.atan2(X-x,Z-z),L=hypot(X-x,Z-z);
    box((x+X)/2,h*.4,(z+Z)/2,w*.96,h*.94,L,0x4a682d,a,mat,false);
    for(let i=.28;i<L;i+=.64){
      const u=mix(x,X,i/L),v=mix(z,Z,i/L);
      instance('tile',u,.81*h,v,w*1.83,1.56,1,pick(shrubs),-1.1+rand(-.42,.42),a+.85,rand(-.3,.3),sprays[0],false);
    }
  }
  function stand(x,z,n,a=0){
    const c=cos(a),s=sin(a);
    for(let k=0;k<n;k++){
      const u=x+.821*k*c,v=z-.821*k*s;
      if(!free(u,v,.36*abs(c)+.84*abs(s),.36*abs(s)+.84*abs(c)))continue;
      ebike(u,v,a+PI/2+rand(-.16,.16),pick(scooters));
      wall(u,v,.56*abs(c)+1.48*abs(s),.56*abs(s)+1.48*abs(c));
    }
  }
  function cars(x,z,n,angle,pitch=5.99){
    const c=cos(angle),s=sin(angle);
    for(let k=0;k<n;k++){
      const u=x+k*s*pitch,v=z+k*c*pitch;
      if(!free(u,v,abs(c)*1.08+abs(s)*2.49,abs(s)*1.08+abs(c)*2.49))continue;
      streetCar(u,v,angle+rand(-.026,.026),pick(paints));
    }
  }
  function bench(x,z,vertical=false){
    const a=vertical?PI/2:0;
    if(!free(x,z,vertical?.51:1.36,vertical?1.36:.51))return;
    box(x,.446,z,2.41,.18,.602,0xada79e,a);
    for(const s of sides)box(x+(vertical?0:.87*s),.207,z+(vertical?.87*s:0),.26,.406,.54,0x938e82,a);
    wall(x,z,vertical?.57:2.39,vertical?2.39:.57);
  }
  // 00:03–05:43. The same pink-gold sign appears twice. Follow the existing
  // red walk to the computing entrance and leave the narrow parking turn free.
  function computing(){
    paving(115,-169.71,189,-169.71,3.4,0x928a7d,.086,5.9);
    cars(120.4,-169.69,11,PI/2);
    for(const x of [121.8,131.4,140.5,150.2,161.2,172,182.54]){
      planter(x,-166.43,11+rand(.3,3),true,0,true);
      cover(x-2.9,-165.12,x+2.63,-165.12,.97,.6);
    }
    for(const x of [132.6,153.6,168.8,177.8]){
      planter(x,-183.11,11.5+rand(.2,2.1),true,0,true);
    }
    stand(153.4,-186.04,7);stand(168.28,-185.8,8);
    paving(181.64,-180.63,189.26,-180.54,3.8,red,.127);
    paving(189.26,-180.54,195.62,-180.32,3.8,red,.13);
    for(let i=0;i<6;i++){
      const z=-186.46-i*7.34,x=192.28-i*.694;
      planter(x,z,12.54+(i%3),true,0,true);
      cover(x-5.99,z+.68,x-6.28,z-4.89,.99,.52);
    }
    paving(195.23,-183.7,190.91,-228.31,3.32,0x918d82,.086,6.15);
    cars(194.97,-187.01,7,-3.0456,6.13);
    stand(179.47,-222.7,6,PI/2);
    // The northern side lane has a lower kerb, parallel vehicles and a palm row.
    for(let k=0;k<6;k++){
      const x=112.69+9.52*k;
      if(free(x,-256.08,1.14)){
        palm(x,-256.08,9.71+rand(.52,2.16));
      }
    }
    paving(114.21,-248.11,162.6,-248.11,2.37,0x857f75,.086,6.15);
    cars(116,-248.48,4,PI/2,6.15);
    cars(140.9,-248.48,4,PI/2,6.15);
    for(let j=0;j<5;j++)planter(103.88,-189.82-11.17*j,rand(10.6,14.9),true,0,true);
    if(free(183.37,-208.13,1.87))bench(183.37,-208.13,true);
    if(free(190.55,-227.8,.22)){
      disk(190.55,1.82,-227.8,.072,3.53,0xa8abac);
      box(190.55,3.35,-227.8,3.4,1.32,.083,0x205586);
      sign('紫荆中路  →',190.55,3.39,-227.75,3.19,.55,'#f9f8e6','SimHei');
      wall(190.55,-227.8,.16,.16);
    }
  }
  function bankWalk(){
    // 12:58–14:42. Alternating parked bikes and cars, with trees outside the
    // through lane. Do not put new vehicles on top of the original rental rows.
    cars(440.52,-271.56,4,PI/2+.08484,6.4);
    cars(468.8,-273.97,3,PI/2+.08484,6.38);
    for(const [x,z,n] of [[455.81,-266.9,7],[469.51,-268.2,5],[488.18,-273.35,4],
                          [518.7,-275.78,6],[532.4,-276.9,4]])stand(x,z,n,.08484);
    for(const x of [453.76,473.39,479.86,499.3,511.41,522.77,531.54]){
      const z=-257-(x-208.11)*.086-9.66;
      planter(x,z,rand(11.22,13.97),true,0,true);
    }
  }
  // 16:00–19:54 and 25:17–27:17. Keep both branches of the road between
  // Qinyuan and the club open. The fence and the green awnings already exist.
  function clubStreet(){
    paving(650,-287.38,653.09,-237.68,3.49,grey,.109);
    for(let j=0;j<6;j++){
      const z=-283.53+7.88*j,x=648.12+j*.47;
      planter(x,z,11.92+j%3,true,0,true);
      if(j!==3)cover(x-.73,z-2.09,x-.47,z+2.75,.69,.52);
    }
    paving(659.71,-281.42,662.05,-242,2.68,0x96948d,.085,6);
    cars(659.92,-278.33,6,.0541,6.12);
    for(const z of [-287.44,-278.63,-256.71,-247.78,-239.71]){
      const x=663.33+.058*(z+287);
      planter(x,z,rand(10.72,12.1),true,0,true);
    }
    stand(663.91,-264.54,8,PI/2);
    planter(653.16,-226.6,12.6,true,0,true);
    planter(664.86,-224.31,11.8,true,0,true);
    // 17:58. Squared-off corner around the marker board at the junction.
    paving(665.33,-222.3,666.51,-216.5,2.54,0xc0bba9,.114);
    paving(666.51,-216.5,681.43,-214.92,2.42,0xc0bba9,.123);
    for(let i=0;i<6;i++)planter(...[[699.26,-202.3],[702.6,-214.6],[708.1,-212.8],[719.42,-195.25],[726.14,-195.25],[732.86,-195.25]][i],12+i%2,false);
    for(let i=0;i<5;i++)planter(745.43+i*11,-181+sin(i)*.64,13.1+i%3,false);
    // Near the hospital vehicles stop at the outer edge of the frontage.
    cars(686.82,-319.17,3,PI/2+.207);
    cars(674.53,-316.22,2,PI/2+.207);
    stand(702,-317.33,6,.048);
    for(let i=0;i<4;i++)planter(672.39+i*8.19,-313.41-i*1.71,10.74+i%3,true,0,true);
    paving(663.97,-323.11,645,-311.07,2.51,red,.109);
    paving(645,-311.07,636,-304.39,2.41,red,.119);
  }
  // 19:34–24:48. Use the actual two diagonal road axes, rather than an
  // orthogonal grid. Lateral distances are positive on the shop side.
  function residential(){
    function lane(x,z,X,Z){
      const L=hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L;
      const at=(t,q=0)=>[x+t*u-q*v,z+t*v+q*u];
      const strip=(t,q,end,w,color=red,level=.116)=>paving(...at(t,q),...at(end,q),w,color,level);
      return {at,strip,L,angle:Math.atan2(u,v)};
    }
    const m=lane(812.14,-166.38,874.74,-242.71);
    // 20:25–21:40. Tree canopy on the road edge with parking parallel to the kerb.
    m.strip(14,-6.87,89,3.63,0x9c907c,.089);
    m.strip(13,-10.01,91,2.26,red,.107);
    for(let k=0;k<9;k++){
      const t=17.24+8.6*k;
      const [x,z]=m.at(t,-11.91);
      planter(x,z,11+rand(1.26,4.5),k%2===0,0,true);
      cover(...m.at(t-2.24,-13.08),...m.at(t+2.24,-13.08),1.16,.68);
    }
    for(const k of [18,24.32,30.66,38.18,44.73,51.24,58.08,64.48,76.14,82.54]){
      cars(...m.at(k,-6.78),1,m.angle);
    }
    for(const t of [16.3,37.37,67.1,88.81]){
      const [u,v]=m.at(t,4.63);
      planter(u,v,11.76,true,0,true);
    }
    const l=lane(874.74,-242.71,914.27,-329.47);
    // 21:58–23:08. The brick strip, rental bikes and institute doors remain.
    // Add to the opposite strip without displacing the existing institute apron.
    l.strip(7.81,-5.32,85.54,3.76,0x9e6050);
    l.strip(8.07,5.24,85.59,3.09,red,.129);
    for(let j=0;j<10;j++){
      const t=9.26+j*8.12;
      for(const side of sides){
        if(side>0&&j===3)continue;
        const [x,z]=l.at(t,side*(side<0?6.61:4.42));
        planter(x,z,12.46+rand(-.81,2.8),j%3!==1,0,true);
      }
      if(j%2!==0)continue;
      cover(...l.at(t,-8.55),...l.at(t+7.71,-8.55),1.11,.83);
    }
    for(const t of [10.77,27.1,43.65,60.34,76.51])stand(...l.at(t,-4.9),6,l.angle-PI/2);
    // 107 04:35–04:37. The area between the housing and the courts is a
    // tree-lined lawn, open in the middle. Avoid wrapping the whole block in trees.
    for(const [x,z,X,Z] of [[861.3,-249.6,887.4,-309.8],[863,-320.72,892,-315.8],
                             [867.82,-271.6,887.14,-263.12],[867.21,-292,897.19,-281.24],
                             [874.84,-308.78,907.15,-309.49]]){
      paving(x,z,X,Z,2.16,0xb8ac98,.102);
    }
    for(const [x,z] of [[865,-263],[867,-275],[871,-277],[880,-286],[883,-288],[880,-301],
                     [874,-298],[869,-291],[865,-301],[891,-310],[898,-303],[881,-312],[874,-317],
                     [865,-315],[891,-322],[900,-321],[878,-323],[869,-325]]){
      planter(x,z,rand(11.23,16.09),false);
    }
    // Join the older court-side parking and the return promenade. The two
    // transverse crossings stay open beyond the existing pair of scooter bays.
    paving(831.61,-253.44,831.61,-319.71,2.13,0xaaa799,.107);
    paving(816.76,-280.31,853.17,-279.42,2.06,0xa0927f,.122);
    paving(830.52,-305.27,852.24,-305.27,2.12,0xaea490,.116);
    paving(830.52,-259.57,853.61,-259.57,2.18,0xb2ac9c,.115);
    for(const z of [-270.32,-286.4,-312.16]){
      paving(836,z,850,z,6.37,0xa29580,.088,0);
      for(let k=0;k<5;k++){
        const x=837.26+k*2.7;
        path(x+1.35,z-2.91,x+1.35,z+2.91,.055,ivory,.099,.019);
        if((k+floor(-z))%4!==0)cars(x,z,1,k%2?.012:PI);
      }
    }
    for(let k=0;k<8;k++){
      const z=-253.39-k*9.43;
      for(const [u,s] of [[833.46,-.25],[852.99,.62]]){
        if(abs(z+260)<1.9||abs(z+279)<1.9||abs(z+305)<1.9)continue;
        planter(u,z+s,rand(10.27,14.28),k%3===0,0,true);
      }
    }
    paving(817.29,-325.53,905.11,-324.07,2.41,grey,.114);
    for(let k=0;k<11;k++){
      const x=818.93+8.21*k;
      if(abs(x-856)<5.73||abs(x-827)<2.5)continue;
      planter(x,-323.65+.018*(x-817),rand(10.62,14.82),true,0,true);
    }
    bench(884.72,-322.46);bench(835.12,-322.53);
  }
  // 27:23–28:25. Stone seats, mottled paths, small workout area with turquoise
  // uprights, purple hand wheels, pale lamps and an open walk towards the bridge.
  function grove(){
    paving(591,-311,595.18,-312.84,1.96,0x9e8e81,.163);
    paving(595.18,-312.84,602.27,-316.28,1.86,0x9e8e81,.16);
    paving(606.5,-335.21,609.2,-342.89,1.84,0xa69180,.14);
    paving(609.2,-342.89,612.91,-354.98,1.84,0xa69180,.142);
    const cyan=0x3a9aa9,purple=0x76547d,matte=0xb05445;
    box(604.2,.05,-309.41,7.46,.171,5.108,matte,0,mat,false);
    paving(603.42,-311.35,602.31,-315.11,1.49,matte,.141,0);
    for(let k=0;k<3;k++){
      const x=601.71+2.49*k,z=-309.61,y=[1.389,2.25,1.768][k];
      disk(x,y*.51+.093,z,.069,y,cyan);
      disk(x,.199,z,.181,.183,purple);
      disk(x,y+.146,z,.098,.101,purple);
      wall(x,z,1.91,1.24);
      for(const s of sides){
        if(!k){
          const X=x+.462*s;
          beam([x,1.03,z],[X,1.229,z],.074,cyan);
          disk(X,1.233,z,.085,.186,cyan);
          for(let j=0;j<14;j++){
            const a=j*TAU/14,b=(j+1)*TAU/14,pt=t=>[X+.376*cos(t),1.239+.202*sin(t),z-.317*sin(t)];
            beam(pt(a),pt(b),.046,purple);
            if(j%5===0)beam([X,1.239,z],pt(a),.027,purple);
          }
        }else if(k===1){
          beam([x,2.274,z],[x+s*.714,2.077,z],.073,purple);
          beam([x+s*.714,2.077,z],[x+s*.714,1.467,z],.056,cyan);
          beam([x+s*.714,1.467,z-.31],[x+s*.714,1.467,z+.31],.061,purple);
        }else{
          beam([x,1.512,z],[x+s*.721,1.466,z],.066,cyan);
          beam([x+s*.721,1.466,z],[x+s*.721,.385,z],.062,cyan);
          box(x+s*.721,.346,z,.301,.084,.625,purple);
          beam([x+s*.721,1.128,z],[x+s*.721,1.134,z-.349],.076,purple);
        }
      }
    }
    bench(595.22,-315.73);bench(611.24,-341.33,true);
    for(const [x,z] of [[598.95,-311.29],[607.71,-319.68],[614.11,-348.5]]){
      if(!free(x,z,.3))continue;
      disk(x,1.57,z,.056,3.12,0xb2b7ae);
      instance('cone',x,3.23,z,.64,.46,.64,0xf2f1d9,PI,0,0,glow,false);
      disk(x,3.463,z,.39,.071,0x55718d);
      wall(x,z,.19,.19);
    }
    for(const [x,z] of [[590.13,-318.92],[597.92,-322.51],[593.48,-327.65],[601.57,-325.41],
                         [610.43,-309.72],[614.1,-312.58],[613.11,-320.22],[609.62,-330.53],
                         [612.52,-332.25],[614.47,-339.12],[611.72,-346.57],[618.87,-346.97]]){
      planter(x,z,rand(10.07,14.62),false);
    }
    for(let j=0;j<97;j++){
      const x=rand(598.16,607.85),z=rand(-318.93,-313.11);
      instance('puff',x,.167,z,.117,.013,.07,pick([0xb09765,0xb28160,0xb18e72]),0,j,0,mat,false);
    }
  }
  function northWalk(){
    // 30:10–31:05. Keep the brick walk behind the existing rail and edge the
    // north side with individual vehicles. No parking on the cycle lane.
    for(const x of [445.5,457.8,464.2,478,485.4,500,506.7,514.12]){
      const z=-392.08-(x-464)*.0275-3.75;
      cars(x,z,1,PI/2+.0275);
    }
    for(const [x,z] of [[434.1,-382.6],[444,-385.2],[454,-386.45],[515,-389.44],
                         [524.65,-383.15],[532.74,-377.32],[541.31,-378.46]]){
      planter(x,z,rand(10.24,14.67),true,0,true);
    }
    // 35:13–36:25. On-street cars face the field; keep both staircase aprons open.
    paving(151.25,-389.61,151.23,-428.52,3.28,grey,.111);
    cars(151.41,-392.39,5,PI,6.19);
    for(let j=0;j<5;j++)planter(148.61,-390.61-j*7.7,11.1+j%3,true,0,true);
    // 35:46 and 35:59. Brick crossing meets the forecourt and separates the
    // red-tiled strip in front of the hall from its flanking setback lawns.
    paving(161.41,-386.04,181.54,-387.85,2.41,red,.138);
    paving(155.69,-390.12,164.28,-386.29,2.37,red,.129);
    for(let k=0;k<8;k++)path(151.66,-383.38+k*.65,159.4,-383.38+k*.65,.32,0xede9d7,.092,.019);
    for(let j=0;j<6;j++){
      const x=194.86+.324*j,z=-321.82-j*9.73;
      planter(x,z,11.55+j%3,true,0,true);
      if(j%2===0)bench(x+2.34,z,true);
    }
  }
  try{computing();bankWalk();clubStreet();residential();grove();northWalk()}
  finally{seed=saved}
}

;

'use strict';
// Route 01 (west entrance and dormitories) and route 02 (north garden to the theatre).
function walkFourth(){
  seed=240102;
  const terracotta=0xae6d58,slate=0x9d9e96;
  function pave(x,z,X,Z,w,c,y=.154){
    path(x,z,X,Z,w+.24,0xb0a898,y-.012,.17);
    path(x,z,X,Z,w,c,y,.17);
    const l=hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z);
    for(let d=1.34;d<l;d+=1.34)
      box(mix(x,X,d/l),y+.001,mix(z,Z,d/l),w,.005,.027,0x807975,a,mat,false);
    avenues.push([x,z,X,Z,w]);
  }
  function clear(x,z,w,d){
    const u=w/2+.06,v=d/2+.06;
    return !onWater(x,z)&&!inHouse(x,z,.35)&&!inHouse(x-u,z-v)&&!inHouse(x+u,z+v)&&
      !solids.some(([a,b,c,h])=>a<x+u&&c>x-u&&b<z+v&&h>z-v);
  }
  function bed(x,z,h=12){
    if(!clear(x,z,1.54,1.54))return;
    box(x,.062,z,1.71,.247,1.67,0xbeb69e,0,mat,false);
    box(x,.185,z,1.48,.023,1.46,0x604b36,0,mat,false);
    tree(x,z,h,0,false,true,true);
  }
  function row(x,z,n,perp=false){
    for(let i=0;i<n;i++){
      const u=x+(perp?i*.876:0),v=z+(perp?0:i*.876);
      if(!clear(u,v,perp?.72:1.59,perp?1.59:.72))continue;
      ebike(u,v,(perp?PI/2:0)+rand(-.09,.09),pick([0x479891,0x282e36,0x90312f,0xb59d5e,0xeeeadb]));
      wall(u,v,perp?.69:1.55,perp?1.55:.69);
    }
  }
  // 01 00:44–01:35. Alley plantings, paved shoulders and parking outside the mesh.
  pave(-168.66,-395,-168.66,-438,2.25,slate,.143);
  for(const z of [-400.5,-407.7,-418.4,-425.4,-433.7])bed(-170.62,z,rand(10.3,13));
  for(const z of [-394.68,-404.04,-422.76,-432.12]){
    if(clear(-166.29,z,1.91,4.88))streetCar(-166.29,z,-.02);
  }
  row(-157.1,-444.12,6,true);row(-128.46,-444.12,5,true);
  row(-88.1,-444.12,5,true);
  // 02 05:10–08:34. The alley and the brick pedestrian strip are distinct from the vehicle lane.
  for(const [z,Z] of [[-391,-435],[-446,-489],[-501,-533]]){
    pave(-100.35,z,-100.35,Z,2.24,terracotta,.158);
    for(let v=z-3;v>Z+1;v-=8.6){
      bed(-98.29,v,rand(10.8,14.1));
      if(clear(-98.46,v-2.57,.7,3.2))hedge(-98.46,v-2.57,.79,3.48,.64);
    }
  }
  for(const z of [-399,-424,-455,-474,-510])row(-112.97,z,6);
  // 01 04:39 and 02 03:56. The road west of the library was bare at the bend.
  pave(-55.7,-260.55,-97,-260.55,2.31,terracotta);
  for(const x of [-61.6,-68.84,-81.14,-88.73,-94.42]){
    bed(x,-262.67,rand(10.3,14.4));
    if(clear(x,-258.08,4.86,1.96))streetCar(x,-258.08,PI/2+.025);
  }
  // 02 02:59–03:34. Shade and narrow planted margins in the North Hall garden.
  for(const s of sides){
    for(const [z,l] of [[-192,5.6],[-201,7.45],[-228,6.73],[-235.14,4.9]]){
      if(clear(s*3.46,z,.72,l))hedge(s*3.46,z,.76,l,.46);
    }
    for(const z of [-194.7,-203.6,-224.7,-231.5]){
      const x=s*(8.04+rand(-.82,.73));
      if(clear(x,z,1.95,2.12))tree(x,z,rand(10,13),0,false,true,true);
    }
  }
  // 01 12:22, 02 09:50–11:11. Keep the long lawn open between the walks.
  pave(196.2,-363.73,208.68,-337.16,2.32,terracotta);
  pave(208.68,-337.16,217.1,-322.88,2.32,terracotta);
  pave(204.36,-346.36,260.36,-346.36,2.23,slate);
  pave(260.36,-346.36,275.61,-337.61,2.23,slate);
  pave(275.61,-337.61,284.24,-328.54,2.23,slate);
  for(let i=0;i<8;i++){
    const x=207.53+i*6.92;
    if(clear(x,-348.73,1.7,1.7))palm(x,-348.73,rand(9.5,12.68));
    if(clear(x+1,-343.91,.81,1.44))hedge(x+1,-343.91,4.41,.91,.68,i%3===1);
    if(i%2===0)bed(x+1.03,-338.3,rand(11,15));
  }
  for(const x of [239.2,247.7,257.91,269.18]){
    if(clear(x,-315.01,5.1,1))hedge(x,-315.01,5.1,.78,.64,true);
    if(clear(x,-321.91,4.3,1))hedge(x,-321.91,4.23,.86,.73);
  }
  // 02 11:48–13:23. Secondary walk turns along the north verge of Zijin Road.
  pave(334,-279.1,389.6,-283.84,2.49,terracotta,.156);
  pave(389.6,-283.84,410.9,-287.25,2.46,terracotta,.158);
  pave(349.56,-280.46,351.07,-295.18,2.23,slate,.15);
  for(let i=0;i<9;i++){
    const x=336.31+i*7.54,z=-281.62-i*.659;
    if(clear(x,z,1.4,1.4))tree(x,z,rand(10,14.5),0,false,true,true);
    if(i!==1&&clear(x+1,z-.58,4.69,.94))hedge(x+1,z-.58,4.69,.94,.56,i%2===1);
  }
  for(const x of [336,342,362,369,384,390]){
    const z=-274.1-(x-334)*.085;
    if(clear(x,z,5.11,1.96))streetCar(x,z,PI/2+.085);
  }
  // 160722 09:51–10:02. The two paths meet in a broad apron below the last step.
  // The radius of the last tread is 34.18. Continue the paving all the way to the T junction.
  const polar=(r,t)=>[313+r*cos(t),-322.5+r*sin(t)];
  const az=1.12;
  path(...polar(34.06,az),...polar(36.85,az),4.68,0xbcb7aa,.145,.19);
  disk(328.64,.041,-290.15,2.66,.193,0xbcb7aa,2.29,mat,false);
  for(const side of sides){
    const a=az+side*.066;
    for(const [r0,r1,y0,y1] of [[26.43,29.64,4.22,2.77],[29.64,30.55,2.77,2.77],[30.55,34.17,2.77,1.12]]){
      const [x,z]=polar(r0,a),[u,v]=polar(r1,a);
      beam([x,y0-.267,z],[u,y1-.267,v],.451,0xa4a297,'box',.451);
      beam([x,y0,z],[u,y1,v],.102,0xe0dcca,'box',.53);
    }
    for(let j=0;j<13;j++){
      const r=30.12+j*.317,t=a+side*.025,[x,z]=polar(r,t),y=.046+(34.17-r)*.47;
      instance('rock',x,y+.233,z,.846,.747,.848,pick([0x688339,0x607937,0x547438]),0,j*.61,0,mat,false);
      for(let k=0;k<7;k++){
        const b=k*2.4+j;
        instance('tile',x+.25*cos(b),y+.46,z+.25*sin(b),.795,.755,1,pick(shrubs),-.79,b,.4,sprays[0],false);
      }
    }
  }
  for(const [x,z,w] of [[327.65,-286.15,4.12],[333.67,-288.33,4.1],[319.2,-286.55,2.15]]){
    hedge(x,z,w,1.13,.85);
    for(let j=0;j<16;j++)instance('puff',x+rand(-w*.5,w*.5),.149,z+rand(.87,1.81),.43,.27,.41,0x729240,0,j,0,mat,false);
  }
}

;

'use strict';
// Fifth pass. Follow the measured faces of district_math, district_courts,
// district_college, district_artwalk and district_tao in the shipped atlas.
// Surfaces use the shared instance cells. Nothing is generated in the frame loop.
function campusFifth(){
  const keepSeed=seed;
  seed=14293905;
  try{
    const white=0xd7d4ca,cream=0xe5e2d8,grey=0x918d84,dark=0x444746;
    const side=PI/2,segments=[-1,1];
    const piece=(x,y,z,w,h,d,c,a=0)=>box(x,y,z,w,h,d,c,a,mat,false);
    const base=(x,z,w,d,y,c)=>piece(x,y*.5-.04,z,w,y+.08,d,c);
    // Local +z points out of the facade. Positive u goes to the viewer's right.
    function face(x,z,a){
      const dx=cos(a),dz=sin(a);
      const point=(u,v)=>[x+dx*u+dz*v,z-dz*u+dx*v];
      const rect=(u,y,v,w,h,d,c,shadow=false)=>{
        const [X,Z]=point(u,v);box(X,y,Z,w,h,d,c,a,mat,shadow);
      };
      const panel=(u,y,v,w,h,m,c=0xffffff)=>{
        const [X,Z]=point(u,v);instance('tile',X,y,Z,w,h,1,c,0,a,0,m,false);
      };
      const pipe=(u,y,v,Y,r,c)=>{
        const [X,Z]=point(u,v);disk(X,(y+Y)*.5,Z,r,Y-y,c);
        for(let h=y+.86;h<Y;h+=3.5)rect(u,h,v*.5,r*2.45,.076,v+r*2.3,grey);
      };
      const ac=(u,y,v=.31)=>{
        rect(u,y,v,1.14,.781,.598,0xc5c4b8,true);
        rect(u,y-.42,v*.5+.12,.98,.099,v+.423,dark);
        panel(u,y,v+.304,1.125,.761,fan);
        rect(u+.458,y+.22,v*.51,.037,.53,v+.04,grey);
      };
      return {point,rect,panel,pipe,ac};
    }
    function painted(w,h,draw){
      return new T.MeshLambertMaterial({map:texture(w,h,draw)});
    }
    const fan=painted(128,96,g=>{
      g.fillStyle='#c6c4b8';g.fillRect(0,0,128,96);
      g.fillStyle='#43484a';g.beginPath();g.arc(46,48,38,0,TAU);g.fill();
      g.strokeStyle='#a6a59b';g.lineWidth=1.4;
      for(let r=5;r<=38;r+=4){g.beginPath();g.arc(46,48,r,0,TAU);g.stroke()}
      for(let y=22;y<=76;y+=4){g.fillStyle='#74776e';g.fillRect(89,y,28,1.7)}
      g.fillStyle='#607689';g.fillRect(95,7,23,8);
    });
    const windowMat=painted(256,192,(g,W,H)=>{
      const panes=['#586776','#344451','#4b606d','#6f7b80','#425365'];
      g.fillStyle='#393d3e';g.fillRect(0,0,W,H);
      g.fillStyle='#cecfc8';g.fillRect(4,6,248,181);
      for(let i=0;i<3;i++){
        const x=10+i*81;
        g.fillStyle=panes[i];g.fillRect(x,12,75,39);
        const grad=g.createLinearGradient(0,55,0,182);
        grad.addColorStop(0,panes[i+1]);grad.addColorStop(1,'#28333d');
        g.fillStyle=grad;g.fillRect(x,56,75,125);
        for(let j=0;j<7;j++){
          g.fillStyle=j%2?'#beb5a682':'#e2ddcbb3';g.fillRect(x+5*j,56,5,125);
        }
      }
      g.fillStyle='#1e252941';g.fillRect(5,5,246,11);
    });
    const grille=painted(256,192,g=>{
      g.fillStyle='#3d464c';g.fillRect(0,0,256,192);
      for(let x=0;x<256;x+=14){
        g.fillStyle=x%28?'#a6a9a5':'#c6c7c0';g.fillRect(x,0,3,192);
        g.fillStyle='#222625';g.fillRect(x+3,0,2,192);
      }
      for(const y of [0,46,92,140,187]){
        g.fillStyle='#a7a9a4';g.fillRect(0,y,256,4);
      }
    });
    // The brick footway, granite and worn concrete are reusable tiles. One
    // plane per patch instead of a solid or collider for every single brick.
    function paving(cols,rows,colors,joint,offset){
      return painted(512,512,(g,W,H)=>{
        const w=W/cols,h=H/rows;
        g.fillStyle=joint;g.fillRect(0,0,W,H);
        for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){
          const x=(i+(offset&&j%2 ? .5:0))*w,y=j*h;
          g.fillStyle=pick(colors);g.fillRect(x+1,y+1,w-1.7,h-1.7);
          g.fillStyle='#ffffff18';g.fillRect(x+1,y+1,w-1.7,2.3);
          g.fillStyle='#221c1b1f';g.fillRect(x+2,y+h-2.3,w-2,1.9);
        }
        for(let j=0;j<8500;j++){
          const n=j<170?rand(5,19):rand(1,3);
          g.fillStyle=j<170?'#4c483b0e':j%2?'#29251d22':'#f8f5e927';
          g.fillRect(rand(0,W),rand(0,H),n,n*rand(.3,1.4));
        }
      });
    }
    const brick=paving(9,18,['#91594c','#9d6557','#925347','#965e51','#aa6b5a'],'#67493f',true);
    const stoneP=paving(6,9,['#a7a49f','#a29f98','#9d9b96','#b1ada9','#96928d'],'#706d67',true);
    const worn=paving(3,4,['#908b83','#9b958b','#9d978d','#8b877f','#8d8a80'],'#67635f',false);
    const lawn=painted(256,256,g=>{
      g.fillStyle='#727e43';g.fillRect(0,0,256,256);
      const palette=['#445b2a','#8d904a','#5b6b37','#a49656','#6a803a','#827040'];
      for(let j=0;j<5900;j++){
        g.fillStyle=pick(palette);g.fillRect(rand(0,256),rand(0,256),rand(1,5),rand(1,4));
      }
    });
    function patch(x,z,w,d,y,m,size=3.2,angle=0,color=0xffffff){
      const nx=Math.max(1,Math.round(w/size)),nz=Math.max(1,Math.round(d/size));
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
        const u=w*((i+.5)/nx-.5),v=d*((j+.5)/nz-.5);
        instance('tile',x+u*cos(angle)+v*sin(angle),y,z-u*sin(angle)+v*cos(angle),
          w/nx,d/nz,1,color,-side,angle,0,m,false);
      }
    }
    // Attach to the underlying slabs and keep the old walkable heights.
    function terrace(x,z,w,d,y){
      patch(x,z,w-.28,d-.28,y+.018,worn,14,0,0xe0ded8);
      for(const k of segments){
        piece(x,y+.157,z+k*(d/2-.11),w,.34,.221,white);
        piece(x+k*(w/2-.11),y+.157,z,.221,.34,d-.442,white);
      }
    }
    function leaves(x,z,w,d,y,count){
      for(let i=0;i<count;i++){
        const X=x+rand(-.5,.5)*w,Z=z+rand(-.5,.5)*d;
        instance('tile',X,y+rand(0,.006),Z,rand(.05,.14),rand(.025,.069),1,
          pick([0x885841,0x9c884d,0xbaa569,0x676a35,0x706438]),-side,rand(0,PI),0,mat,false);
      }
    }
    // Inward-facing elevations were bare in the view through the side gate.
    function bays(f,n,spacing,levels,first,step,w,h,depth=.16,grate=false){
      for(let j=0;j<levels;j++){
        const y=first+j*step;
        f.rect(0,y-h/2-.11,depth*.5,n*spacing,.18,depth+.17,white,true);
        for(let i=0;i<n;i++){
          const u=(i-(n-1)/2)*spacing;
          f.rect(u,y,depth*.5-.016,w+.095,h+.112,depth+.019,0x9d9d98);
          f.panel(u,y,depth,w,h,grate&&j===0?grille:windowMat,
            (i+3*j)%4===1?0xd2d5d6:0xffffff);
          f.rect(u,y+h/2+.05,depth*.5,w+.14,.113,depth+.05,0xc3beb3);
        }
      }
    }
    // 001–036 and 107–113. Use the original trunk positions in courtyards.js.
    const barkMat=painted(256,512,g=>{
      g.fillStyle='#645343';g.fillRect(0,0,256,512);
      const brown=['#4b3b30','#756351','#8a7866','#473e36','#605143','#a38d74'];
      for(let j=0;j<2450;j++){
        const x=rand(-2,258),y=rand(-39,511),l=rand(7,48);
        g.strokeStyle=pick(brown);g.lineWidth=rand(.51,3.16);
        g.beginPath();g.moveTo(x,y);
        g.quadraticCurveTo(x+rand(-7,7),y+l*.38,x+rand(-3,3),y+l);g.stroke();
      }
    });
    // Follow the existing tree's lean and taper all the way to its branches.
    // Index the planted bases once. Leave every original matrix untouched.
    const oldBases=new Map();
    const treeKey=(x,z)=>Math.round(x*100)+':'+Math.round(z*100);
    for(const {type,material,items} of groups.values()){
      if(type!=='cone'||material!==bark)continue;
      for(const [m] of items){
        const a=m.elements;
        if(a[5]<4||abs(a[13]-.5*a[5])>.03||a[12]<106||a[12]>126||a[14]<-80||a[14]>-25)continue;
        oldBases.set(treeKey(a[12]-.5*a[4],a[14]-.5*a[6]),a);
      }
    }
    function oldTrunk(x,z){
      const a=oldBases.get(treeKey(x,z));
      if(!a)return;
      const axis=new V(a[4],a[5],a[6]),length=axis.length();
      const q=new T.Quaternion().setFromUnitVectors(up,axis.normalize());
      const diameter=Math.max(.68,Math.hypot(a[0],a[1],a[2])+.065);
      instance('cone',a[12],a[13],a[14],diameter,length,diameter,0xffffff,q,0,0,barkMat,true);
      wall(x,z,diameter*.93,diameter*.93);
      for(let i=0;i<6;i++){
        const a=i*1.047+rand(0,.31),u=cos(a),v=sin(a);
        beam([x+.43*u,.168,z+.427*v],[x+.253*u,rand(.57,1.41),z+.249*v],.147,0x73614e,'cone');
      }
      shade(x,z,2.41,2.37,.44,.188);
    }
    function maths(){
      patch(122.29,-65.77,3.79,26.2,.162,worn,3.76);
      patch(122.29,-34.06,3.79,20.8,.162,worn,3.76);
      for(const z of [-78,-69,-61,-55,-44,-36,-28]){
        for(const x of [108.3,123.7]){
          oldTrunk(x,z);
          base(x,z,1.36,2.12,.176,0x695438);
          patch(x,z,1.34,2.1,.18,lawn,2,0,0xb59174);
          leaves(x,z,1.53,2.84,.185,17);
        }
      }
      for(const z of [-71.15,-66.46,-60.4,-56.54]){
        piece(129.207,3.605,z,.121,.195,1.73,0x625e56);
      }
      for(const z of [-74.59,-68.31,-62.73,-57.82]){
        piece(126.968,.543,z,.122,1.084,.174,0x756e61);
        for(let k=0;k<3;k++)piece(126.902,.268+k*.315,z,.025,.062,.176,0x635e57);
      }
      patch(125.08,-48.9,8.84,1.83,.202,worn,2.43);
      patch(127.78,-51.083,8.18,2.46,.221,brick,2.44);
      patch(130.59,-49.08,2.81,1.438,.208,worn,2.5);
      patch(148.38,-48.76,31.91,7.81,.207,worn,4);
      patch(126.01,-63.67,1.45,18.63,.153,worn,3.73,0,0xb09476);
      leaves(122.58,-66.44,2.68,24.21,.17,74);
      for(const z of [-48.51,-49.24]){
        piece(126.89,.204,z,.886,.022,.62,0x69645b);
        piece(126.89,.216,z,.81,.012,.558,grey);
        for(const k of segments)piece(126.89+.292*k,.223,z,.038,.006,.139,dark);
      }
      // Preserve the existing paired covers, scooter shelters and overhead clearance.
      for(const [x,z,n,dir] of [[145.773,-51.856,7,1],[137.889,-46.263,8,-1]]){
        for(let k=0;k<=n;k++){
          const u=x+2.598*k;
          for(const s of segments)beam([u,2.096,z+s*(s===dir?1.241:1.171)],[u,2.61,z+s*.727],.04,0x536153,'box');
        }
        for(let k=-3;k<=3;k++)piece(x+n*1.299,2.714,z+.351*k,n*2.598,.045,.036,0x4f7562);
      }
      for(const z of [-51.19,-48.21]){
        piece(132.359,1.606,z,.105,2.718,.057,0x6b6a65);
        for(const y of [.59,2.13])piece(132.409,y,z,.185,.134,.111,0x77766e);
      }
      // New nosing strips aligned with mathRise4 and the old four risers.
      for(const [x,z,w,s,h] of [[161.4,-23.3,8.6,1,.145],[163.35,-45.2,4.7,-1,.13],
          [139.354,-52.898,12.923,1,.13]]){
        for(let i=0;i<4;i++){
          const y=.72-i*h,v=z+s*(i+.5)*.4;
          piece(x,y-.009,v,w,.024,.396,i%2?0x948f84:0x9e978d);
          piece(x,y+.004,v+s*.154,w,.009,.049,0x514d46);
        }
      }
      // The five panels are anonymous layout marks. No names or portraits.
      for(let k=0;k<5;k++){
        const z=-34.37+1.017*k;
        for(let i=0;i<3;i++){
          piece(165.489,2.49-i*.112,z+.12,.018,.033,.458,0x70695d);
        }
        piece(165.482,2.398,z-.247,.025,.377,.24,k%2?0x85543f:0x57738d);
        piece(165.479,2.687,z,.022,.068,.68,0xac503a);
      }
      // West gable: the original blue sashes behind the new barred window groups.
      const west=face(132.4,-35,-side);
      for(let f=0;f<6;f++){
        const y=2.44+f*3.45;
        for(const k of [-1,0,1]){
          if(f===1||f>=3&&k===0)continue;
          west.rect(4.14*k,y,.047,2.711,2.023,.277,0x484b4a);
          west.panel(4.14*k,y,.196,2.74,2.01,grille);
          for(const v of [-.95,.96])west.rect(4.14*k,y+v,.102,2.81,.052,.271,0xb1afa2);
        }
        if(f>0)west.ac(f%2?-6.42:6.45,y-.34);
      }
      west.pipe(-7.939,.09,.227,21.95,.076,0x948d7e);
      west.pipe(7.41,.09,.211,11.22,.061,0xba9444);
      west.rect(.09,3.591,.152,15.48,.079,.121,0x64625a);
      west.rect(-3.12,1.11,.098,1.089,.56,.211,0x717471);
      const front=face(161.4,-26,0);
      for(const k of [-6,-4,-1,2,5]){
        for(let j=2;j<6;j++){
          const y=2.27+j*3.58;
          if(j>=3&&k<-1)front.panel(k*4.37,y,.129,3.596,2.35,grille);
          if((j+k)%3!==1&&(j+k)%3!==-2&&j%2===0){
            front.ac(k*4.37-.59,y-1.21,.458);front.ac(k*4.37+.59,y-1.21,.458);
          }
        }
      }
      for(const u of [-24.13,-11.01,11.11,24.22])front.pipe(u,5.41,.674,22,.061,0xa6a7a0);
      patch(140.39,-12.636,29.77,5.28,.144,lawn,3.7);
      leaves(140.39,-12.636,29.77,5.27,.153,84);
      leaves(160.21,-16.25,9.32,7.96,.157,73);
      terrace(161.405,-35.2,58.74,19.41,22.415);
      terrace(148.87,-63.32,32.07,13.96,8.519);
      // The opening across the lane is an existing U-shaped court, 23 m wide.
      const court=face(70.85,-54,side);
      bays(court,6,3.74,5,2.347,3.57,2.81,2.083,.171,true);
      for(const s of segments){
        const flank=face(87.023,-54+11.71*s,s<0?0:PI);
        bays(flank,8,3.989,6,2.276,3.55,2.936,2.008,.173,true);
        for(const u of [-12.01,11.93])flank.pipe(u,.016,.234,22.414,.115,grey);
      }
      for(const u of [-7.481,7.481])court.pipe(u,.04,.259,19.731,.135,grey);
      base(87.39,-54,32.96,5.243,.102,0x878479);
      patch(87.39,-54,32.823,5.21,.108,worn,5.21);
      for(const z of [-61.71,-46.17]){
        for(const x of [78.31,88.62,98.69]){
          if(!inHouse(x,z,1.1))tree(x,z,10+rand(-1,2),0,true,true,true);
        }
        hedge(87.69,z,23.4,1.31,.783);
      }
      for(const z of [-38.17,-28.95])hedge(105.247,z,1.213,3.48,.842);
    }
    // 037–058, 095–097. Rear elevations, courtyard ends and the low return
    // read most clearly from a moving or airborne camera.
    function southStreet(){
      const geo=face(226,19.93,-side);
      bays(geo,3,3.258,6,2.21,3.72,2.047,2.123,.139,true);
      geo.pipe(-5.23,0,.137,23.36,.08,grey);
      geo.pipe(5.23,0,.15,23.36,.08,grey);
      for(let i=1;i<=5;i++)geo.ac(i%2?-1.67:1.67,1.112+i*3.72);
      for(const y of [3.827,11.32,18.76])geo.rect(0,y,.011,12.94,.27,.171,0x99adb5);
      const hotel=face(193.76,27.78,side);
      bays(hotel,2,3.12,2,2.29,3.62,2.17,2.19,.126);
      for(const y of [4.027,8.071])hotel.rect(0,y,.112,7.37,.306,.29,0xb3b4ad);
      for(const x of [148.19,154.612,160.23,179.85,186.55,192.81]){
        for(const y of [2.872,6.42])piece(x,y,24.043,4.77,.074,.663,0xc6b8a6);
      }
      terrace(261,19.43,70.29,14.58,23.76);
      // Use the existing hotel name stone at x=186,z=9.6. Preserve the car barrier.
      for(const x of [179.12,192.6]){
        hedge(x,10.41,2.56,2.14,.88);
        hedge(x,10.51,2.07,1.87,1.375,true);
      }
      base(186,11.59,10.76,1.82,.132,0x647539);
      patch(186,11.59,10.65,1.76,.141,lawn);
      hedge(186,11.65,9.77,1.21,.816);
      for(const x of [162.07,177.97])for(let i=0;i<13;i++){
        piece(x,.172,6.84+i*.442,.137,.143,.441,i%2?0xdba83a:dark);
      }
      for(const x of [165.22,174.48]){
        path(x,11.52,x,15.18,.126,cream,.154,.054);
        for(const s of segments)path(x+s*.49,14.37,x,15.2,.123,cream,.157,.043);
      }
      patch(215,8.682,20.25,6.12,.101,worn,4.8);
      patch(256.1,2.389,5.21,2.137,.156,stoneP);
      patch(280.12,7.24,9.13,2.58,.132,worn);
      leaves(262,4.82,27.99,5.44,.167,71);
      hedge(313.06,7.9,10.24,1.12,.574);
      // The third teaching block is rotated by .55 radians in the exported plan.
      const bearing=PI+.55,art=face(364.335,-6.315,bearing);
      const back=face(...art.point(0,-16.685),bearing+PI);
      bays(back,18,4.241,3,2.58,4.052,2.706,2.287,.158,true);
      for(const s of segments){
        const sideWing=face(...art.point(39*s,-8.41),bearing+s*side);
        bays(sideWing,4,3.881,3,2.61,4.053,2.49,2.332,.134);
        for(const y of [4.296,8.349,12.401]){
          sideWing.rect(0,y,.03,16.559,.473,.296,0xe2c78d);
        }
        for(const u of [-6.86,6.86])sideWing.pipe(u,.13,.164,12.71,.075,0xaaa396);
      }
      // Keep the axis of the asphalt footway clear. Age only the outer margins.
      const A=face(354.51,-22.371,Math.atan2(-13.19,-21.485));
      for(const s of segments){
        for(let k=0;k<7;k++){
          const [x,z]=A.point(s*1.347,2.52+k*3.287);
          leaves(x,z,.763,.77,.134,7);
        }
      }
      for(const [x,z,w,d] of [[339.31,-41.94,1.61,3.3],[344,-45.88,2.526,1.757],
          [352.68,-47.88,4.26,1.072],[354.38,-32.98,3.63,1.231],[360.43,-64.11,5.04,1.528]]){
        base(x,z,w,d,.123,0x637541);
        patch(x,z,w,d,.131,lawn,2.74);
        hedge(x,z,w*.84,d*.82,.47);
      }
      patch(350.176,-43.66,1.123,6.62,.138,worn,1.76);
      patch(355.48,-39.92,9.64,.882,.151,worn,1.71);
      const room=face(350.73,-43.74,-side);
      room.rect(0,.486,.039,6.788,.682,.108,0x837e71);
      room.pipe(2.93,.15,.132,4.073,.072,0x83887e);
      for(let j=0;j<7;j++)room.rect(j*.873-2.62,.671,.102,.018,.256,.026,0x70695e);
      // Match the cream flank visible through the grove and behind the service room.
      const school=face(351,-89.69,-side),wing=face(387,-69.44,-side);
      bays(school,4,4.12,6,2.39,3.56,2.22,2.11,.122,true);
      bays(wing,5,4.07,6,2.35,3.56,2.218,2.117,.121,true);
      for(const f of [school,wing]){
        f.pipe(-7.93,0,.188,21.816,.08,0x93988e);
        for(let i=0;i<4;i++)f.ac(i%2?4.46:-4.51,4.89+3.56*i);
      }
      const south=face(379,-98.69,PI);
      for(const u of [-24.66,24.66]){
        south.pipe(u,.03,.34,21.91,.082,0xb1a89a);
        for(let k=0;k<4;k++)south.ac(u+1.0,1.659+3.56*k,.461);
      }
      terrace(379,-89.69,55.91,17.857,21.96);
      for(const s of segments){
        for(let i=0;i<6;i++){
          const x=368+s*11.223,z=-79.536+i*.912,y=1.85-i*.19;
          piece(x,y-.09,z,1.367,.189,.913,0x8e8a82);
          for(let k=0;k<4;k++){
            instance('tile',x-.45+k*.3,y+.215,z,.68,.55,1,pick(shrubs),-.79,k*.96,.06,sprays[0],false);
          }
        }
      }
      patch(373.04,-103.48,38.7,2.282,.123,stoneP,3.91);
      patch(370,-116.274,63.294,2.97,.133,stoneP,3.47,.0167);
      for(const x of [359.11,367.7,375.93,385.65,394.31]){
        patch(x,-114.43,1.49,1.49,.141,lawn,2,0,0xbb9d7c);
        leaves(x,-114.43,1.61,2.23,.153,11);
      }
      for(const [x,z] of [[332,-60],[341,-62],[346,-76],[356,-55],[373,-46],[382,-55],[336,-31],[387,-36]]){
        base(x,z,1.862,1.818,.134,0x74573d);
        patch(x,z,1.83,1.79,.141,lawn,2,0,0xaa976e);
        leaves(x,z,2.572,2.573,.155,20);
      }
      leaves(383.1,-131.41,8.64,8.27,.138,63);
    }
    // 058–077 and 098–106. The museum has small divided windows and vertical
    // pilasters. Leave the portal and the existing right-to-left lettering intact.
    function museum(){
      function wallBand(x,z,a,n,width,first=.17){
        const f=face(x,z,a),w=n*width;
        f.rect(0,8.035,first*.5,w,16.026,first+.07,0xc9c5ba);
        f.rect(0,.414,first,w,.628,.105,0x8a877e);
        for(let i=0;i<=n;i++){
          const u=(i-n*.5)*width;
          f.rect(u,8.059,first+.074,.163,16.041,.228,white,true);
          if(i===n)break;
          for(let k=0;k<4;k++){
            const y=2.348+3.693*k;
            f.panel(u+width*.5,y,first+.053,1.885,2.082,windowMat,(i+k)%3?0xffffff:0xd7d9dd);
            f.rect(u+width*.5,y-1.08,first+.07,1.99,.126,.201,0xaea99e);
            f.rect(u+width*.5,y+1.076,first+.05,1.99,.117,.169,white);
          }
        }
        f.rect(0,15.877,first+.04,w+.17,.341,.461,cream,true);
      }
      wallBand(306,-72.96,side,11,2.791,.237);
      wallBand(294.639,-88.409,PI,8,2.781,.28);
      wallBand(250.142,-88.409,PI,8,2.799,.28);
      const top=face(271,-88.41,PI);
      top.rect(0,15.057,.265,24.77,2.023,.537,0xc9c5ba);
      for(let i=-5;i<=5;i++)top.panel(2.218*i,15.037,.548,1.912,1.67,windowMat);
      for(let i=-5.5;i<=5.5;i++)top.rect(2.218*i,10.529,.436,.115,10.831,.45,cream);
      top.rect(0,16.024,.393,25.2,.279,.677,white);
      for(const s of segments){
        for(let k=0;k<12;k++)top.rect(s*(4.01+.14*k),1.877,.666,.063,3.448,.286,0x4b392e);
        top.rect(s*6.92,2.112,.667,1.19,2.578,.278,0x635143);
      }
      patch(313.99,-85.54,2.74,14.81,.158,brick,2.61,0,0xe9dfd6);
      patch(295.32,-93.04,40.06,2.089,.167,brick,2.42);
      patch(314,-57.41,2.76,41.25,.153,brick,2.69);
      patch(308.74,-76.98,4.281,25.11,.123,worn,3.64);
      patch(271,-91.604,21.036,5.914,.158,stoneP,3.881);
      for(let j=0;j<31;j++){
        const x=rand(261,281),z=rand(-94.411,-91.061);
        piece(x,.159,z,rand(.11,.43),.012,rand(.079,.265),pick([0x827d78,0x777471,0x918a82]));
      }
      leaves(312.5,-78.92,3.39,20.14,.173,59);
      for(const z of [-71.37,-81.43]){
        const x=311.41;
        if(!inHouse(x,z,.73)&&!solids.some(([l,t,r,b])=>x>l-.64&&x<r+.64&&z>t-.64&&z<b+.64)){
          tree(x,z,8.79,0,false,true,true);
        }
      }
      terrace(272.45,-75.71,66.46,24.97,16.11);
    }
    function liru(){
      // Clad the blank plinth on the east of the south wing, never the open link.
      const end=face(289,-151.628,side);
      end.rect(0,3.277,.092,18.516,6.43,.212,0xd8d7cf);
      for(const u of [-5.981,1.075,6.34]){
        end.rect(u,1.623,.216,2.157,3.19,.127,0x8e9190);
        for(const s of segments)end.rect(u+.51*s,1.523,.291,.99,2.91,.062,0xbcc0ba);
        end.rect(u,1.59,.335,.044,.562,.039,dark);
      }
      for(const y of [.276,3.384,6.383])end.rect(0,y,.196,18.472,.088,.206,grey);
      for(let j=0;j<13;j++){
        end.rect(j*1.502-9.012,4.815,.218,.028,3.069,.047,0x9f9e97);
      }
      end.rect(0,6.559,.352,18.61,.236,1.478,cream,true);
      for(const s of segments)end.rect(s*8.487,3.264,.253,.661,6.403,.604,cream);
      for(let j=0;j<15;j++)end.rect(j*1.31-9.17,12.52,.873,.061,11.473,.164,0xc1c0b9);
      // Mark the inner return of the covered wing while preserving the through-walk.
      const northEnd=face(301.076,-210.97,side);
      for(let j=0;j<17;j++)northEnd.rect(-11.31+j*1.398,15.629,.071,.111,10.265,.18,0xb5b6b0);
      for(const y of [10.41,20.79])northEnd.rect(0,y,.073,24.12,.302,.476,cream);
      for(const j of [0,1,2,3]){
        for(const z of [-192.76,-181.16,-168.66]){
          piece(301.387,5.147+4.25*j,z,.124,.175,11.773,0x9c9d99);
        }
      }
      // North soffit and the grated channel on the apron. Keep cones and rope visible.
      for(let i=0;i<25;i++)piece(237.4+1.714*i,9.334,-223.549,.043,.087,4.001,0x858988);
      piece(258,.146,-234.51,75.91,.019,.247,0x555759);
      for(let k=0;k<42;k++)piece(221.12+k*1.798,.156,-234.51,.046,.013,.254,0x939490);
      terrace(258,-211,86.31,28.46,21.323);
      for(const x of [240,258,276]){
        const f=face(x,-151.589,0);
        for(let k=0;k<5;k++)f.rect(0,55.813+k*.184,.061,5.994,.094,.136,0x737b7b);
        piece(x,57.323,-155,9.06,.131,6.921,0xb7b8b3);
      }
      // Walks, surveyed lawn islands and brown grass beneath the staked saplings.
      patch(254.082,-117.93,5.73,12.51,.167,stoneP,3.59);
      patch(284.903,-107.662,82.204,3.063,.127,stoneP,3.461,.0032);
      // 104–105. The fire plug stands between the direction board and the
      // staked tree, off the crossing. Match the other six on this street.
      base(218.94,-106.188,49.256,2.156,.128,0x998f85);
      patch(218.94,-106.188,49.19,2.097,.135,stoneP,3.421);
      for(const [x,z] of [[198,-106],[222,-105],[230,-105],[239,-105]]){
        base(x,z,1.29,1.32,.139,0x6f713d);
        patch(x,z,1.258,1.285,.144,lawn);
      }
      disk(195.96,.591,-105.636,.148,.914,0xb52425);
      disk(195.96,1.056,-105.636,.211,.193,0x991912);
      beam([195.96,.75,-105.905],[195.96,.75,-105.367],.244,0xaf3024);
      disk(195.96,1.17,-105.636,.085,.072,0x483d35);
      wall(195.96,-105.636,.354,.512);
      patch(309.938,-141.202,2.38,54.602,.136,stoneP,3.215);
      patch(305.6,-206.611,4.886,57.94,.127,stoneP,3.758);
      patch(257.5,-240,97.71,5.867,.128,stoneP,3.813);
      for(const x of [236.62,273.2,284.81])patch(x,-123,9.8,6.84,.161,lawn,3.072,0,0xffebc3);
      for(const z of [-162,-153.5,-145,-137,-127,-119]){
        patch(311.64,z,1.569,1.579,.145,lawn,2,0,0xd2ac8b);
        leaves(311.64,z,1.751,1.88,.151,14);
      }
      for(const x of [246.72,258,268.93,280,292.58,301.91,314.7]){
        patch(x,-106.25,1.77,1.77,.142,lawn,2,0,0xba9278);
        leaves(x,-106.25,1.95,2.166,.151,10);
      }
      patch(302.883,-191.03,4.38,16.203,.146,lawn);
      patch(303.932,-214.68,4.81,23.728,.163,lawn,3.28);
      patch(313.6,-137.47,4.711,46.033,.098,lawn,3.671);
      for(const x of [281,293.52])patch(x,-235.86,8.48,2.232,.154,lawn,2.816);
      for(const x of [291.47,302.34]){
        const z=x<300?-128.7:-114.7;
        base(x,z,1.745,1.754,.147,0x817657);
        patch(x,z,1.716,1.723,.154,lawn,2,0,0xdba684);
      }
      for(const z of [-187.91,-196.62,-216.23,-222.19]){
        leaves(303.75,z,3.625,4.254,.174,27);
      }
    }
    // 078–088. The two-storey service return follows the same rotated datum
    // as _tao_shell. Keep its gold entrance, lift and all three doorways.
    function taoService(){
      const yaw=Math.atan2(7.14,87.31)-side;
      const tao=face(322.88+7.14*39/87.31,-210.3,yaw);
      const service=face(...tao.point(37.35,-4.047),yaw);
      service.pipe(-8.96,.12,.246,9.57,.046,0xcaa238);
      for(const u of [-5.821,1.968,9.582])service.pipe(u,.09,.108,9.67,.062,0x908e85);
      for(const h of [4.835,5.017,9.486])service.rect(0,h,.058,21.223,.088,.126,0x665f56);
      for(let i=0;i<5;i++){
        const u=-7.87+i*3.986;
        if(i!==3)service.ac(u+.199,6.081);
        service.rect(u,6.55,.104,1.451,.063,.221,0x9a9285);
        if(i===2||i===4)continue;
        service.rect(u,1.319,.022,1.892,2.612,.135,0x686968);
        for(const s of segments)service.rect(u+.432*s,1.307,.109,.834,2.439,.076,0x595953);
        for(let j=0;j<6;j++)service.rect(u,2.118-.079*j,.156,1.631,.042,.093,0x393a38);
        service.rect(u,2.831,.598,2.512,.18,1.35,0x525d56,true);
        for(const s of segments)service.rect(u+1.088*s,2.828,.474,.061,.235,.969,0x5e584b);
      }
      // Preserve existing tilted collectors. Exhaust cowls on the lower parapet.
      for(const u of [-6.94,-4.15,3.88,8.54]){
        service.rect(u,10.193,-1.298,.582,.934,.632,0x939891,true);
        service.rect(u,10.682,-1.135,.913,.432,1.082,0xadaba1,true);
        service.rect(u,10.576,-.597,.733,.189,.052,dark);
      }
      // Return wall has its own clamped conduit below the dark window band.
      for(const u of [-13.28,-10.47,-2.49,8.92,14.33]){
        tao.ac(u,5.347,.769);
        tao.rect(u,5.904,.453,1.211,.069,.421,0x8a8279);
      }
      for(const u of [-17.651,17.98])tao.pipe(u,4.89,.49,21.82,.082,0xa79b86);
      patch(325.16,-168.24,5.066,18.79,.126,stoneP,3.725);
      base(329.693,-171.285,3.964,13.741,.109,0x8c8b82);
      patch(329.693,-171.285,3.91,13.693,.12,worn,3.989);
      for(const [x,z,w,d] of [[314.3,-252.52,5.61,2.02],[319.8,-255.8,5.54,2.05]]){
        for(let i=0;i<36;i++){
          instance('tile',x+rand(-.5,.5)*w,rand(.54,.75),z+rand(-.5,.5)*d,.766,.614,1,
            pick([0x755044,0x62383b,0x512f2d,0x6e803b]),rand(-1.3,.3),rand(0,PI),.01,sprays[0],false);
        }
      }
      leaves(317.26,-255.84,5.43,4.48,.147,41);
      const low=face(352.32,-251.846,PI+Math.atan2(4.94,58.75));
      low.rect(0,8.912,.747,59.21,.071,.968,grey);
      for(const u of [-17.84,-12.49,12.43,22.06])low.pipe(u,.064,.537,9.47,.068,0x9e998c);
    }
    function residence(){
      // 089–094. Keep the gold-letter gable mostly solid as in 090.
      const gable=face(498.048,-204.502,-side+.06);
      gable.rect(.59,.32,.427,9.542,.618,.147,0x978975);
      gable.rect(.59,3.563,.369,9.547,.2,.186,0xbcb9b0);
      for(const u of [-3.92,5.103])gable.rect(u,15.497,.393,.143,29.557,.134,0xc1bfb5);
      const end=face(498.24,-204.58,-side);
      // The two real narrow gable vents are retained. Add railing bars and
      // varied, supported laundry silhouettes on the two recessed gallery bays.
      for(let j=0;j<9;j++){
        const y=5.904+3.471*j;
        for(const u of [13.842,19.524]){
          const w=u<15?2.197:4.874;
          const c=u<15?u+.319:u;
          end.rect(c,y-.549,-2.377,w,.095,.179,0x888887);
          end.rect(c,y-1.293,-2.383,w,.182,.196,0x878580);
          for(let k=0;k<=Math.round(w/.261);k++){
            const n=Math.round(w/.261);
            end.rect(c+w*(k/n-.5),y-.906,-2.297,.041,.694,.059,0x77736e);
          }
          if((j+Math.round(u))%3===0)continue;
          end.rect(c,y+.838,-3.128,w,.048,.082,0x797066);
          for(const s of segments)end.rect(c+s*(w/2-.026),y+.854,-3.598,.051,.067,1.018,grey);
          for(let k=0;k<3;k++){
            const X=c-w*.286+w*.286*k,h=rand(.715,1.203);
            end.rect(X,y+.843-h*.5,-3.086,.48,h,.059,pick([0x414653,0x963f34,0xc4c9c6,0x567094,0x755243]));
          }
        }
      }
      end.rect(13.852,3.917,-5.615,15.89,.337,3.463,0x999088,true);
      for(let i=0;i<4;i++)end.rect(8.173+i*4.13,3.665,-5.615,.176,.224,3.433,0x5c5850);
      for(const z of [-194.601,-188.451]){
        hedge(498.21,z,1.63,2.483,.711,true);
        for(let i=0;i<8;i++){
          const t=TAU*i/8;
          instance('tile',498.312+.376*cos(t),1.342,z+.376*sin(t),1.672,1.462,1,pick(shrubs),
            -.414,t,.176,sprays[0],false);
        }
        disk(498.31,.819,z,.108,1.27,0x705842);
      }
      const rear=face(518,-205.7,PI+.06);
      const back=face(...rear.point(-3,-4.154),.06);
      bays(back,8,3.576,8,5.282,3.301,2.712,2.003,.168);
      for(const z of [-182.53,-171.94]){
        patch(499.71,z,4.422,4.795,.132,brick,2.337);
        leaves(499.71,z,4.21,4.39,.149,19);
      }
      // Finish the worn path visible through the existing opening. No collider
      // or object crosses the service lane, vehicle turn or zebra crossing.
      base(505.84,-177.36,7.692,1.927,.095,0x837e76);
      patch(505.84,-177.36,7.673,1.913,.107,worn,2.448);
      path(449.438,-171.115,484.311,-173.258,.185,grey,.131,.077);
      path(486.159,-170.441,486.554,-163.76,1.27,0x787674,.111,.034);
      for(const s of segments)path(486.159+s*.619,-170.441,486.554+s*.619,-163.76,.054,dark,.119,.018);
      for(const [x,z] of [[485,-208.5],[484.95,-201],[486.11,-194],[487.6,-185.4],
          [486.87,-174.56],[478.34,-172.95],[470.7,-172.68],[460.81,-171.94],
          [450.3,-171.13],[438.86,-170.46],[428.72,-169.94],[498.18,-182.78],
          [498.76,-173.02],[498.02,-165.87]]){
        patch(x,z,2.127,2.063,.139,lawn,2,0,0xc3a687);
        leaves(x,z,2.239,2.283,.151,14);
      }
    }
    maths();
    southStreet();
    museum();
    liru();
    taoService();
    residence();
    hallLines5();
  }finally{
    seed=keepSeed;
  }
}


;

'use strict';
// 160722, frames 114–195. Use the same local coordinates as district_lawn,
// district_eastwalk and district_waterwalk. All meshes go through the campus
// detail bands, shadow pass and flight-clearance index.
function lakeFifth(){
  const before=seed;seed=16072205;
  const edge=0xb8b1a6,stone=0x91877d,dark=0x464644,cream=0xd6cebd;
  function axis(x,z,a){
    const c=cos(a),s=sin(a);
    const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    const add=(u,y,v,w,h,d,col,solid=false)=>{
      const [X,Z]=at(u,v);box(X,y,Z,w,h,d,col,a,mat,solid);
    };
    function ac(u,y,v){
      add(u,y,v+.204,.856,.606,.448,0xbab6ac);
      add(u-.088,y,v+.44,.454,.433,.033,0x595956);
      for(let j=-1;j<=1;j++)add(u-.088,y+j*.122,v+.46,.484,.023,.028,edge);
      add(u,y-.33,v+.21,.953,.071,.552,0x7b746c);
    }
    return {at,add,ac,a};
  }
  function face(id,i=0){
    const ring=atlas.plan.forms[id].outer,[x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length];
    return axis((x+X)*.5,(z+Z)*.5,Math.atan2(z-Z,X-x)+PI);
  }
  function free(x,z,g=.74){
    return !inHouse(x,z,g)&&!onWater(x,z)&&
      !solids.some(([l,n,r,s])=>x>l-g&&x<r+g&&z>n-g&&z<s+g);
  }
  function plant(x,z,h=12,full=false){
    if(!free(x,z,1.22))return;
    tree(x,z,h,0,!full,true,true);
  }
  // Fine foliage is a low wind-driven cover, not a second line of obstacles.
  function clump(x,z,r=.9,h=.67,base=.05,wine=false){
    const leaf=wine?[0x603741,0x683a46,0x593845]:[0x526832,0x3c562b,0x6d823b,0x43602e];
    instance('rock',x,base+h*.39,z,r,h*.81,r*.94,pick(leaf),.07,rand(0,PI),0,mat,false);
    for(let j=0;j<3;j++)instance('tile',x+.21*r*cos(j*2.1),base+h*.76,z+.21*r*sin(j*2.1),
      r*1.18,h*1.12,1,pick(leaf),-1.02+rand(-.44,.22),j*2.1,.23,sprays[0],false);
  }
  function row(x,z,X,Z,w,h,base=.04,wine=false,step=.81){
    const n=Math.ceil(hypot(X-x,Z-z)/step);
    for(let i=0;i<=n;i++)clump(mix(x,X,i/n),mix(z,Z,i/n),w,h*rand(.87,1.09),base,wine);
  }
  // Change the existing finish in place. No extra layer across the sloped
  // bridge decks, stairs, stone guards, corner landings or drainage channels.
  function finishes(){
    for(const o of scene.children){
      const n=o.name||'';
      const zig=n.startsWith('63 ·')&&n.includes('折桥 · 第'),arch=n.startsWith('14 · 情人桥'),
        grove=n.includes('平梯、草中汀步'),paths=n.includes('四支林间步道'),
        statue=n.includes('八角三级台'),door=n.includes('东门外廊、贴面柱'),
        park=n.includes('沿街低楼'),court=n.includes('开口加固的网门'),
        yard=n.includes('三阶通长石台'),hall=n.includes('手球馆 · 西侧玻璃'),
        club=n.includes('教工俱乐部')&&n.includes('红砖');
      if(!(zig||arch||grove||paths||statue||door||park||court||yard||hall||club))continue;
      const attrs=o.geometry?.attributes;
      if(!attrs?.finish||!attrs.color)continue;
      const p=attrs.position.array,c=attrs.color.array,f=attrs.finish.array;
      for(let j=0,k=0;j<f.length;j+=3,k+=9){
        const y=(p[k+1]+p[k+4]+p[k+7])/3;
        let r=1,g=1,b=1;
        if(arch||zig){
          if(zig&&c[k]<109){r=.72;g=.81;b=.9}
          else {r=arch?.43:.52;g=r*1.045;b=r*1.17}
        }else if(grove||paths||statue||court){
          if(y>.47||f[j]===3||c[k]<63||c[k+1]<52)continue;
          r=.52;g=.56;b=.67;
        }else if(door){
          if(y<.78||y>1.31||c[k]>85&&c[k+1]>85)continue;
          if(y<1.15){r=1.28;g=1.44;b=.54}else{r=.53;g=1.08;b=1.36}
        }else if(park||club){
          if(f[j]!==3||y>.2)continue;
          r=.71;g=.79;b=.91;
        }else if(hall){
          if(c[k]<c[k+1]*1.5||f[j]!==4)continue;
          r=.83;g=.95;b=.97;
        }else if(yard){
          if(y>.33)continue;
          r=.69;g=.69;b=.71;
        }
        for(let t=k;t<k+9;t+=3){
          c[t]=min(255,Math.round(c[t]*r));c[t+1]=min(255,Math.round(c[t+1]*g));c[t+2]=min(255,Math.round(c[t+2]*b));
        }
      }
      attrs.color.needsUpdate=true;
    }
  }
  // Shared pavers. The second pattern follows the irregular broken stone in
  // the east entrance photo. A jittered grid connects all four adjacent edges.
  function pavingMaterial(broken){
    const map=texture(512,512,(g,N)=>{
      const palette=broken?['#937666','#947c77','#746966','#887671','#ac9078','#72716f','#9d9286','#887572']:
        ['#985e54','#895149','#92564d','#894f48','#965a53','#995f57','#93524b'];
      g.fillStyle=broken?'#685f59':'#5f453f';g.fillRect(0,0,N,N);
      if(!broken){
        for(let i=0;i<24;i++)for(let j=-1;j<12;j++){
          g.fillStyle=pick(palette);
          g.fillRect((j+.5*(i%2))*N/12+.8,i*N/24+.7,N/12-1.6,N/24-1.4);
        }
      }else{
        const k=13,S=N/k,points=[];
        for(let j=0;j<=k;j++)for(let i=0;i<=k;i++)
          points.push([(i+(i&&i<k?rand(-.37,.37):0))*S,(j+(j&&j<k?rand(-.37,.37):0))*S]);
        for(let j=0;j<k;j++)for(let i=0;i<k;i++){
          const a=j*(k+1)+i,list=[a,a+1,a+k+2,a+k+1];
          if((j+i)%2)list.push(list.shift());
          const polys=rand()<.46?[list]:[list.slice(0,3),[list[2],list[3],list[0]]];
          for(const poly of polys){
            g.beginPath();for(const p of poly)g.lineTo(...points[p]);g.closePath();
            g.fillStyle=pick(palette);g.fill();g.lineWidth=2.2;g.strokeStyle='#5d5551';g.stroke();
          }
        }
      }
      for(let i=0;i<13800;i++){
        g.fillStyle=i%2?'#35272229':'#ffefcf21';g.fillRect(rand(0,N),rand(0,N),rand(.7,2.9),rand(.8,2.6));
      }
    });
    return new T.MeshLambertMaterial({map});
  }
  function strip(x,z,X,Z,w,y,m){
    const length=hypot(X-x,Z-z),n=max(1,Math.round(length/w)),a=Math.atan2(X-x,Z-z);
    for(let i=0;i<n;i++)instance('tile',mix(x,X,(i+.5)/n),y,mix(z,Z,(i+.5)/n),
      w,length/n,1,0xffffff,-PI/2,a,0,m,false);
  }
  function computing(brick){
    // The side wing meets the west tiled gable at x=114. Project the glass
    // band and deep brown mullions from the wall, with the AC on the shelf.
    const f=axis(114,-217,-PI/2);
    f.add(7.6,11.44,.25,3.12,22.86,.54,0xd4d1c5);
    for(let k=0;k<6;k++){
      const y=2.44+k*3.45;
      f.add(12.39,y,.249,6.536,2.473,.23,0x443932);
      for(let j=0;j<4;j++){
        const x=9.976+1.61*j;
        f.add(x,y,.377,1.54,2.31,.052,[0x403936,0x383535,0x4a3d34,0x554c43][(j+k)%4]);
        f.add(x-.781,y,.406,.07,2.35,.099,0x2e2723);
      }
      f.add(12.39,y-.15,.415,6.49,.093,.104,0x302924);
      f.add(12.39,y-1.269,.406,6.685,.171,1.16,0xdad5c8,true);
      if(k%2===0)f.ac(10.17,y-.866,.418);
      if(k===0||k===1)for(let j=0;j<25;j++)f.add(9.27+j*.26,y-.6,.478,.032,1.03,.045,dark);
    }
    // The return at the south end actually ends at x=177.3.
    const e=axis(177.3,-196.82,PI/2);
    for(let k=0;k<6;k++){
      const y=2.36+3.62*k;
      e.add(-1.5,y,.079,6.536,1.91,.18,0x393e40);
      e.add(-1.5,y-.986,.191,6.81,.173,.556,cream,true);
      for(let i=0;i<6;i++)e.add(-4.64+1.249*i,y,.21,.062,1.892,.105,0xa39e91);
      if(k%2)e.ac(2.41,y-.53,.019);
    }
    for(const u of [-5.232,4.212])e.add(u,11.532,.071,.095,22.921,.138,edge);
    const p=[[189.27,-180.54],[187.522,-207.19],[184.734,-232.716],[181.7,-242.6]];
    for(let j=1;j<p.length;j++){
      const [x,z]=p[j-1],[X,Z]=p[j],a=Math.atan2(X-x,Z-z);
      strip(x,z,X,Z,3.83,.13+j*.002,brick);
      for(const [u,w,c] of [[-2.43,1.09,0x8b635b],[-1.91,.16,0x867b71],[1.86,.183,0x877f76]]){
        const dx=u*cos(a),dz=-u*sin(a);path(x+dx,z+dz,X+dx,Z+dz,w,c,.144+j*.002,.074);
      }
      for(let i=1;i<4;i++)box(mix(x,X,i/4),.148,mix(z,Z,i/4),3.72,.008,.104,0x83736d,a,mat,false);
    }
    row(178.73,-191.27,178.73,-201.79,1.53,.46);
    row(182.01,-207.31,182.01,-221.23,1.32,.39);
    for(let i=0;i<6;i++){
      const z=-186.46-i*7.34,x=192.28-i*.694;
      box(x,.156,z,1.48,.037,1.51,0x72804a,.09,mat,false);
    }
    box(187.6,.155,-205.9,.74,.022,.71,0x69625d,.075,mat,false);
    for(let j=0;j<5;j++)box(187.4+.097*j,.171,-205.9,.027,.013,.518,dark,.075,mat,false);
    // A bent white turn arrow in the narrow approach, clear of the car bays.
    for(const [x,z,X,Z] of [[186.82,-239.8,185.33,-242.73],[185.33,-242.73,183.82,-243.56],
      [183.82,-243.56,184.22,-242.53],[183.82,-243.56,184.95,-243.73]])
      path(x+1.16,z,X+1.16,Z,.155,0xe0dbcc,.084,.024);
    for(const x of [121,153.8])box(x,.081,-253.47,24.82,.049,4.26,0x828283,.00384,asphalt,false);
    for(const x of [116,137.61,154.28,166.56])plant(x,-183.62,12.1);
    for(const x of [118.5,147,162.72]){
      path(x-1.7,-184,x+1.7,-184,1.49,stone,.116,.061);
      row(x-1.12,-184,x+1.12,-184,1.27,.59,.128);
    }
    row(113,-257,163,-257,1.09,.61,.03,false,1.26);
  }
  function grove(){
    // Low beds stay below the blue directional signs in the roundabout.
    for(let i=0;i<28;i++){
      const a=i*TAU/28;
      clump(193+5.86*cos(a),-254.863+5.86*sin(a),1.62,.66,.54,true);
    }
    for(let i=0;i<29;i++){
      const x=364.78+2.33*sin(i*.127)+i*.126+.123*cos(i*2.21),z=-294.92-i*.896;
      disk(x,-.027,z,.91+rand(0,.35),.091,0x61593d,.59,mat,false);
    }
    for(const [x,z] of [[389.6,-317.7],[394.6,-312.7],[394.2,-304.1],[404.1,-310.8],[400.1,-322.4],
      [407.6,-323.7],[412.3,-315.8],[417.1,-313.7],[425.9,-316.8],[435.4,-291.7],[442.6,-290.2]]){
      plant(x,z,rand(11.6,15.7),x<410);
    }
    for(const [x,z,X,Z] of [[388.4,-319.8,394.1,-313.2],[395.5,-310.2,396.5,-301.7],
      [403,-314,404,-302.3],[407,-316.6,413.5,-318.53],[417.4,-315.3,419,-308.4],
      [423.9,-314.8,423.9,-308.3],[430.3,-296.5,435.6,-289],[434,-288,444.8,-289.1]])
      row(x,z,X,Z,1.52,.84,.05,false,1.21);
    for(const [x,z] of [[390.24,-320.13],[404.7,-306.4]]){
      if(!free(x,z,1.39))continue;
      box(x,.429,z,2.27,.145,.553,stone);
      for(const s of [-1,1])box(x+s*.858,.186,z,.151,.355,.499,stone);
      wall(x,z,2.33,.57);
    }
  }
  function shop(brick){
    for(const id of [37,38]){
      const f=face(id);
      // A shallow projecting fascia, metal joints, clear door pull and deep
      // mullions across the two original banks. Retain their actual signs.
      const bays=id===37?[[21.25,12.22],[6.55,17.14],[-14.13,24.16]]:
        [[1.32,8.22],[9.55,8.22],[17.78,8.22],[23.81,3.88],[-14.46,22.3]];
      for(const [x,w] of bays){
        f.add(x,3.598,2.445,w-.09,.121,.275,dark,true);
        f.add(x,3.514,2.52,w-.12,.033,.083,0xb2af99);
        for(const side of [-1,1]){
          f.add(x+(w/2-.144)*side,2.16,1.428,.158,2.83,.53,edge);
          f.add(x+side*.83,2.142,1.264,.062,2.844,.172,dark);
          f.add(x+side*.191,2.08,1.353,.045,.83,.059,0xc4c2ad);
        }
        f.add(x,3.27,1.285,w-.22,.092,.174,0x545251);
      }
      for(let k=0;k<5;k++){
        const y=id===37?5.293+k*3.49:4.924+k*3.378;
        for(let j=-6;j<=6;j++)if((j+2*k)%3===0){
          const u=j*(id===37?3.58:3.657);
          f.ac(u-.55,y+1.52,.54);
          f.add(u+.31,y+2.23,1.81,2.5,.041,.044,0x74726c);
          if((j+k)%2)f.add(u+.81,y+1.76,1.81,.584,.91,.053,pick([0xa4a8a6,0xb4988f,0x7e8991]));
        }
      }
      for(const u of (id===37?[-16.4,-1.1,14.2]:[-16,1,16])){
        const v=id===37?9.55:12.03;
        if(id===37)row(...f.at(u-1.47,v),...f.at(u+1.47,v),1.39,.69,.35);
      }
    }
    // Bank frontage and the side of the canteen use the same red paver.
    const q=face(47),broken=pavingMaterial(true);
    strip(...q.at(-41.18,7.46),...q.at(-19.51,7.46),4.8,.386,broken);
    for(const s of [-1,1]){
      const u=-30.352+s*8.169;
      for(const v of [2.31,3.42,4.257])row(...q.at(u-1.46,v),...q.at(u+1.46,v),1.251,.564,1.137,true);
      row(...q.at(u-1.937,5.109),...q.at(u+1.937,5.109),.758,.476,1.06,false,.45);
      for(const i of [-1,1])row(...q.at(u+1.94*i,1.91),...q.at(u+1.94*i,4.91),.643,.468,1.053,false,.53);
    }
    // The curved portions already have radial joints. Only replace the
    // central section between them, outside the main stair landing.
    for(const [x,X] of [[552.14,577.83],[617.74,631.94]]){
      strip(x,qinyuanWalkZ(x),X,qinyuanWalkZ(X),2.26,.166,brick);
    }
    row(553,-277.04,564,-278.41,.74,.531,.13);
    for(const [x,z] of [[646.57,-281.8],[665.29,-274.3],[666.1,-249.7],[653.8,-234.2],[662.33,-230.6],
        [741.11,-192.63],[755.84,-193],[766.62,-192.74],[778.52,-192.59],[795.45,-188.81],[805.62,-184.9]]){
      plant(x,z,12.53,true);
    }
    for(const [x,z,X,Z] of [[651.5,-281,653.54,-240.81],[740,-187.88,769,-186.95],[769,-186.95,780.29,-186.7],[780.29,-186.7,799.51,-181.21]]){
      const d=hypot(X-x,Z-z),angle=Math.atan2(X-x,Z-z),w=x<700?2.497:4.74;
      path(x,z,X,Z,w,0x8a8076,.123,.07);
      for(let k=2.93;k<d;k+=2.93)box(mix(x,X,k/d),.124,mix(z,Z,k/d),w,.008,.041,0x5f5a52,angle,mat,false);
    }
  }
  // Draw the unobserved tower returns with the same storey heights and
  // colours as their photographed fronts, not a new footprint or entrance.
  function tower(f,u,v,w,d,base,count,step,rim){
    const top=base+count*step;
    for(let side=-1;side<=1;side+=2){
      const end=u+side*w/2;
      for(let j=0;j<count;j++){
        const y=base+(j+.5)*step;
        f.add(end+side*.068,y,v,.183,1.915,d*.68,0x44474b);
        f.add(end+side*.16,y-.994,v,.489,.169,d*.738,rim);
      }
      for(let j=-3;j<=3;j++)f.add(end+side*.121,base+count*step*.5,v+d*j*.096,
        .212,count*step,.219,j===0?rim:0x96655e);
      // Close the roof edge on the returns as viewed from the air.
      f.add(end,top+.206,v,.318,.547,d+.34,rim);
    }
    const back=v-d/2;
    for(let j=0;j<count;j++){
      const y=base+(j+.5)*step;
      f.add(u,y,back-.05,w-1.67,1.991,.16,pick([0x3a4546,0x514a44,0x525454]));
      f.add(u,y-.993,back-.22,w-1.07,.216,.71,0xbdb4a4);
      for(let t=-1;t<=1;t++){
        const q=u+t*w*.309;
        f.add(q,y-.626,back-.561,w*.199,.688,.119,rim);
        f.add(q,y-.246,back-.597,w*.199,.087,.16,0xbdb3a7);
      }
    }
    for(let j=-6;j<=6;j++)f.add(u+j*w*.073,base+count*step*.5,back-.114,
      j%3===0?.617:.145,count*step,.436,j%3===0?rim:0xa77466);
    f.add(u,top+.21,back,w+.051,.527,.33,rim);
    f.add(u,top+.21,v+d/2,w+.051,.527,.33,rim);
    for(const s of [-1,1]){
      f.add(u+w*s*.232,top+.968,v,4.03,2.114,3.777,0xab9585,true);
      f.add(u+w*s*.232,top+2.083,v,4.511,.218,4.131,rim,true);
    }
  }
  function village(){
    const m=face(55),i=face(97,1);
    tower(m,-13.53,-19.355,54.215,24.142,11.371,15,3.181,0xd3b4a4);
    for(const x of [-19.232,15.984])tower(i,x,-11.049,25.712,19.355,16.355,14,3.311,0xd4b3a1);
    // Retail village. Preserve the exit, the two ramps and the orange name.
    for(let j=-5;j<=5;j++){
      const u=j*8.034;
      m.add(u,7.294,1.44,7.34,.102,.569,0x988575);
      if(j%2===0)m.ac(u-2.56,7.7,1.325);
      for(const s of [-1,1])m.add(u+s*3.881,2.603,1.66,.235,3.791,.773,0xb58476);
    }
    for(const u of [-37,-27,-19,1,33]){
      m.add(u,2.097,1.773,.89,1.34,.104,0xeee3c2);
      m.add(u,2.421,1.835,.776,.493,.045,0x823f35);
      for(let k=0;k<3;k++)m.add(u,2.034-k*.164,1.84,.62,.066,.042,0x4b5559);
    }
    // Recessed three-bay stair windows seen above the institute entrance.
    for(const y of [6.316,9.62])for(let j=0;j<3;j++){
      const x=-2.42+j*1.76;
      i.add(x,y,1.453,.916,2.72,.213,0x373c40);
      i.add(x,y+.323,1.609,.951,.071,.099,edge);
      i.add(x-.062,y,1.583,.048,2.683,.073,0x948371);
      for(const s of [-1,1])i.add(x+s*.502,y,1.562,.147,2.99,.566,0xb27b6d);
      i.add(x,y-1.367,1.563,1.133,.125,.653,0xc48a80);
    }
    i.add(0,1.891,1.702,6.342,3.31,.265,0x242a2d);
    for(let j=-3;j<=3;j++)i.add(j*.988,1.83,1.881,.067,3.203,.104,0x686768);
    for(let j=0;j<2;j++)i.add(0,2.662+j*.481,1.907,6.217,.068,.121,0x78776f);
    i.add(0,3.407,3.419,5.92,.157,.306,0xbfc6b7);
    for(const x of [-26.63,-10.4,4.87,15.61,28.52]){
      row(...i.at(x-1.47,4.31),...i.at(x+1.47,4.31),1.74,1.03,.12);
      i.add(x,.178,4.32,4.259,.118,1.762,0x627043);
    }
    for(const x of [877.6,885.13,891.43,902.66]){
      const z=-248.2-(x-877.6)*2.2;
      plant(x-2.71,z-1.21,13.2);
    }
    for(const [x,z] of [[810.65,-179.4],[816.67,-186.87],[823.35,-195.46],[836.54,-211.25],[847.19,-223.46],
       [854.62,-232.82],[869.37,-262.87],[873.56,-274.63],[873.2,-286.91],[889.25,-296.12],[884.4,-313.11]])
      plant(x,z,14.4);
    for(const [x,z,X,Z] of [[735.4,-323.5,756.4,-323.5],[764.8,-323.5,784.9,-323.5],
      [877.8,-318.4,886.29,-316.6],[868.8,-313.6,868.8,-304.9],[683.1,-314.82,691.4,-316.44]])
      row(x,z,X,Z,1.03,.706,.075,false,1.16);
    for(const x of [739.67,748.83,757.92,769.26,781.89])plant(x,-323.7,11.66,true);
  }
  function eastNineteen(){
    // Navigation photo 105 identifies East 19 and its southern annex west
    // of the East 12/13 row. North fencing follows the skewed service lane.
    const p=typeof works19!=='undefined'?works19:[[437.6,-161.25],[493.3,-164.1],[493.3,-116.8],[437.6,-116.8]];
    wallIndex.push([...bounds(p),p]);
    // The original massing stays in place. Temporary netting and rails are
    // attached to the surveyed outer faces, without an extra road collider.
    const net=texture(128,128,(g,N)=>{
      g.fillStyle='#427568';g.fillRect(0,0,N,N);
      for(let k=0;k<N;k+=4){
        g.fillStyle=k%16?'#2d564c':'#214737';
        g.fillRect(0,k,N,1);g.fillRect(k,0,1,N);
      }
      for(let q=0;q<N;q+=32){g.fillStyle='#6d8a7a';g.fillRect(q,0,2,N)}
    });
    const screen=new T.MeshLambertMaterial({map:net});
    for(const [id,h] of [[39,18.395],[40,21.885]]){
      const ring=atlas.plan.forms[id].outer;
      for(let j=0;j<ring.length;j++){
        const [x,z]=ring[j],[X,Z]=ring[(j+1)%ring.length],f=face(id,j);
        const d=hypot(X-x,Z-z),n=Math.ceil(d/4.4),step=d/n;
        const bays=Math.ceil((h-1.4)/3.45),pitch=(h-.95)/bays;
        for(let k=0;k<=n;k++){
          const u=-d/2+k*step;
          f.add(u,h/2+.374,.48,.105,h+.74,.11,0x929591);
          if(k===n)continue;
          const [a,b]=f.at(u+step/2,.409);
          for(let t=0;t<bays;t++)instance('tile',a,1.526+(t+.5)*pitch,b,
            step+.026,pitch+.02,1,pick([0xd9ddda,0xf1f0ee,0xd7d6ce]),0,f.a,0,screen,false);
        }
        for(let k=0;k<=bays;k++)f.add(0,1.524+k*pitch,.484,d+.56,.104,.142,0x9b9e94);
      }
    }

    for(let j=0;j<4;j++){
      const [x,z]=p[j],[X,Z]=p[(j+1)%4],length=hypot(X-x,Z-z);
      const f=axis((x+X)/2,(z+Z)/2,Math.atan2(z-Z,X-x)+PI);
      const count=Math.ceil(length/2.72),span=length/count;
      f.add(0,1.485,0,length+.134,2.824,.129,0xa9b5bc,true);
      f.add(0,1.424,.043,length+.153,.841,.069,0x39678a);
      f.add(0,2.9,0,length+.259,.121,.258,0x31556c,true);
      f.add(0,.334,0,length+.232,.534,.338,0xe4b242);
      for(let k=0;k<=count;k++){
        const u=k*span-length/2;
        f.add(u,1.559,0,.103,2.806,.219,0x637178);
        if(k===count)continue;
        for(let q=0;q<4;q++){
          const [a,b]=f.at(u+(q+.5)*span/4,.181);
          instance('box',a,.345,b,.313,.551,.024,0x353439,0,f.a,-.53,mat,false);
        }
      }
      f.add(0,1.742,.151,8.185,1.569,.144,0xe9e5cd);
      f.add(0,1.742,.226,8.023,1.383,.046,0x1e4965);
      const [a,b]=f.at(0,.277);
      sign('东十九 · 施工中',a,1.752,b,6.711,.912,'#fff4d0','SimHei',f.a);
    }
  }
  function northShore(brick){
    // 30:12–31:05, front row only. Avoid changing the more distant blocks
    // for which the footage only confirms a general outline.
    for(let j=0;j<3;j++){
      const x=[445,505,577][j]+1.43*sin(j),z=-417-(j>1?3:0),
        w=[39.2,45.4,41.1][j],n=6+(2*j)%3,f=axis(x,z,0);
      for(let k=0;k<n;k++){
        const y=1.93+3.07*k;
        for(const b of [-3,-1,1,3]){
          const u=w*b/8;
          f.add(u,y+.974,6.116,w*.179,.168,1.166,0x9e9789,true);
          f.add(u,y-.768,6.42,w*.177,.762,.327,pick([0xa49685,0x988a7c,0xb3a795]));
          if((k+b)%3!==0){
            f.add(u,y+.29,6.528,w*.174,1.206,.079,pick([0x62615a,0x575d5b,0x777168]));
            for(const t of [-2,-1,0,1,2])f.add(u+t*w*.0419,y+.29,6.603,.057,1.257,.096,0xb6b2ab);
          }else{
            f.add(u,y+.066,6.581,w*.174,.056,.087,0x6f716d);
            for(const s of [-1,1])f.add(u+s*w*.086,y+.24,6.137,.163,1.379,1.054,0xb6ad99);
          }
          if(k>0&&(k+b)%2===0)f.ac(u+w*.101,y-.34,5.865);
        }
        for(const s of [-1,1]){
          f.add(s*(w*.5+.061),y,-2.733,.122,1.422,1.728,0x4d5657);
          f.add(s*(w*.5+.107),y-.779,-2.733,.353,.127,1.909,0x9a9286);
        }
      }
      for(const t of [-1,0,1])f.add(w*t*.249,n*1.535,5.991,.156,n*3.07,.163,0x81776b);
    }
    for(const [x,z,X,Z] of [[441,-379.19,477.36,-385.94],[477.36,-385.94,514.99,-385.94],
                            [514.99,-385.94,530.98,-370.6],[530.98,-370.6,540,-369.9]]){
      const len=hypot(X-x,Z-z),dx=(Z-z)/len,dz=(x-X)/len;
      strip(x+1.506*dx,z+1.506*dz,X+1.506*dx,Z+1.506*dz,2.687,.188,brick);
      for(let p=3.51;p<len-1.1;p+=4.68){
        const u=mix(x,X,p/len)+3.98*dx,v=mix(z,Z,p/len)+3.98*dz;
        if(v< -388.6&&u>478&&u<515)continue;
        if(free(u,v,.49))clump(u,v,.884,.839);
      }
    }
    for(const [x,z] of [[442,-384.49],[449.7,-385.88],[467.35,-388.3],[473,-388.94],
      [520.75,-386.43],[526.51,-380.66],[534.88,-375.86],[540.21,-379.14],[553.1,-384.15],
      [553.15,-323.85],[559.41,-329.68],[562.42,-333.8],[573.9,-332.27],[583.71,-325.96],
      [592.17,-306.9],[604.11,-322.64],[623.25,-310.15],[636.3,-311.57]])plant(x,z,12.8,true);
    for(const [x,z,X,Z] of [[537.8,-376.61,537.8,-383.12],[552,-378.6,552,-387.5],
        [583,-313,594,-317],[575,-328,584,-329],[563.4,-335.7,559.7,-330.1],[405,-386.16,415,-386.7],
        [427,-379.47,435,-379.04],[553,-326.9,561,-326.9],[612,-307.5,622,-308.9]])
      row(x,z,X,Z,1.246,.623,.055,false,1.18);
    // Dark stone aprons at the arch. Stop before the deck and preserve the
    // original curved bridge collision profile and the cycle crossing.
    // 29:28 and 30:05 in 160722. One uninterrupted paved return at each end.
    for(const end of [-1,1]){
      const z=-354+20*end,N=end===1?20:24;
      for(let row=0;row<N;row++){
        const a=row*.5,shift=end===1?0:-.078*(a+.25);
        const bedWidth=mix(5.02,end===1?4.72:4.52,clamp(a/2));
        const slope=.014*clamp((a-2)/1.5),base=.18-slope;
        box(546+shift,base-.059,z+end*(a+.25),bedWidth,.094,.5,0x534d47,0,mat,false);
        const n=row%2?6:5;
        for(let j=0;j<n;j++){
          const l=max(0,j-.5*(row%2)),r=min(5,j+1-.5*(row%2));
          const c=[0x9b9991,0xa2a097,0xaba69e,0x9a978e,0x948f86][(j*7+row*13+(row*j)%3)%5];
          box(546+shift+((l+r)*.1-.5)*bedWidth,base-.037,z+end*(a+.25),
            (r-l)*bedWidth*.2-.011,.074,.489,c,0,mat,false);
        }
      }

    }
    for(const x of [325.73,336.69,352.37,366.19,378.55,391.77,404.51]){
      const z=-394.72-(x-332)*.0276;
      if(free(x,z,1.51))plant(x,z,14.4,true);
      row(x+.43,z-.507,x+4.63,z-.684,1.21,.69);
    }
  }
  function handball(){
    const g=axis(222.71,-416.29,.078-PI/2);
    for(const u of [-12.1,-7.74,7.74,12.1,17.32]){
      plant(...g.at(u,39.19),13.61,true);
      row(...g.at(u-1.96,39.09),...g.at(u+1.96,39.09),1.494,.754,.067,true);
    }
    for(const u of [-8.41,9.41]){
      row(...g.at(u-2.96,45.13),...g.at(u+2.96,45.13),1.18,.621);
    }
    // Street lamps face the lawn side of the approach. No posts on the steps.
    for(const u of [-9.47,9.47]){
      const [x,z]=g.at(u,44.548);
      if(!free(x,z,.29))continue;
      disk(x,2.741,z,.091,5.42,0x447587);
      g.add(u,5.472,44.806,1.26,.129,.713,0x607b84);
      g.add(u,5.398,44.806,1.093,.043,.493,0xd8cfab);
      wall(x,z,.206,.206);
    }
    for(const z of [-326.3,-336.27,-359.37,-367.14])plant(181.48,z,12.52,true);
  }
  try{
    const brick=pavingMaterial(false);
    finishes();computing(brick);grove();shop(brick);village();
    northShore(brick);handball();eastNineteen();
  }finally{seed=before}
}


;

'use strict';
// 01, 02 and 06. Local metre coordinates match district_residence, district_west,
// district_axis, district_southfix and the 0.86 radian theatre frame in photo_details.
function westFifth(){
  const old=seed;seed=502018;
  const milk=0xdddcd5,stoneGrey=0x98948c,alu=0xc5c6bf,rose=0xc07b70,
        ironwork=0x455054,porcelain=0xbbafa3,offwhite=0xe4e1cc;
  const face=(x,z,a)=>{
    const C=cos(a),S=sin(a);
    return (u,y,v,w,h,d,c,material=mat,shadow=false)=>
      box(x+u*C+v*S,y,z-u*S+v*C,w,h,d,c,a,material,shadow);
  };
  const flat=(x,z,w,d,c,y=.14,m=mat)=>box(x,(y-.02)/2,z,w,y+.02,d,c,0,m,false);
  const line=(x,z,w,d,c,y)=>box(x,y-.008,z,w,.016,d,c,0,mat,false);
  const barkBases=[];
  // Thin trunks enter the global collision index only at bake(). Reserve the bases here too.
  for(const g of groups.values())if(g.type==='cone'&&g.material===bark){
    for(const [m] of g.items){
      const a=m.elements;
      if(a[13]-.5*a[5]<.18&&a[5]>2.5)barkBases.push([a[12]-.5*a[4],a[14]-.5*a[6]]);
    }
  }
  function free(x,z,w,d){
    const W=w/2+.12,D=d/2+.12;
    return !inHouse(x,z,.18)&&!onWater(x,z)&&
      !sides.some(s=>sides.some(t=>inHouse(x+W*s,z+D*t,.08)))&&
      !solids.some(([a,b,c,e])=>a<x+W&&c>x-W&&b<z+D&&e>z-D)&&
      !barkBases.some(([u,v])=>abs(x-u)<W+.42&&abs(z-v)<D+.42);
  }
  function plant(x,z,h){
    if(free(x,z,2.16,2.16))tree(x,z,h,0,false,true,true);
  }
  function scooters(x,z,n){
    for(let i=0;i<n;i++){
      const u=x+.94*i;
      if(!free(u,z,.79,1.86))continue;
      ebike(u,z,PI/2+rand(-.08,.08),pick([0xdcd8cb,0x286b71,0x323643,0xa5c7be,0x5e3e42]));
      wall(u,z,.76,1.79);
    }
  }
  function shrubsAt(x,z,w,d,h){
    if(free(x,z,w,d))hedge(x,z,w,d,h);
  }
  // Modify only matching colours of the baked, unindexed Blender surfaces.
  // Keep the stair profile, top normals, colliders, slab joints and imported vertex finish.
  function patina(key,changes){
    const palette=changes.map(([from,to])=>[from,to].map(v=>new T.Color(v).toArray().map(n=>Math.round(n*255))));
    for(const mesh of scene.children){
      if(!mesh.name.includes(key)||!mesh.geometry?.attributes.color)continue;
      const attr=mesh.geometry.attributes.color,c=attr.array;
      for(let i=0;i<c.length;i+=3){
        for(const [a,b] of palette)if(a[0]===c[i]&&a[1]===c[i+1]&&a[2]===c[i+2]){
          c.set(b,i);break;
        }
      }
      attr.needsUpdate=true;
    }
  }
  function dormEnds(){
    patina('西区学生公寓',[[0xc46761,0xc67e74]]);
    // 01 00:44 and 00:55. Fit each return to the two 9.12 m bars,
    // leaving the middle gallery doors, awning and through-steps as modelled.
    for(const [x,z,w,d,open] of [[-139,-416.3,51.2,37.4,false],[-68.2,-417.1,52.8,39.9,true],
                                [-139,-517.2,56.1,34.8,false],[-67.1,-518.2,50.7,33.7,true]]){
      for(const s of sides){
        if(s>0&&open)continue;
        for(const t of sides){
          const b=face(x+s*w/2,z+t*(d-9.12)/2,s*PI/2);
          b(0,1.67,.034,9.08,3.24,.108,rose);
          b(0,.284,.101,9.11,.44,.077,stoneGrey);
          b(0,3.33,.432,9.15,.18,1.02,milk,mat,true);
          b(0,19.57,.165,9.12,.254,.5,milk,mat,true);
          b(-4.27,9.96,.096,.126,19.29,.216,0xb9b6aa);
          for(let j=0;j<6;j++){
            const y=1.816+3.264*j;
            if(j)b(0,y,.046,9.09,j%2?1.42:1.07,.115,j%2?rose:0xcfcfc9);
            for(const u of [-2.88,0,2.88]){
              b(u,y,.11,1.98,1.206,.077,0x866f63);
              b(u,y,.16,1.824,1.031,.049,pick([0x47545b,0x526068,0x657475,0x596569]),glass);
              b(u,y,.199,.066,1.048,.047,alu);
              b(u,y-.62,.151,2.064,.091,.271,milk);
              if(j===0)for(let k=-4;k<=4;k++)if(k)b(u+.185*k,y,.208,.034,1.055,.038,ironwork);
            }
            if(j&&t===-1){
              b(3.981,y-.235,.284,.693,.56,.443,milk);
              b(3.981,y-.21,.517,.529,.378,.045,0x697374);
            }
          }
        }
      }
    }
    // Low green-roof building along the campus boundary. Screen two rows of
    // continuous reflective panels with plaster spandrels and framed windows.
    const a=PI/2-.012;
    const b=face(-177.65+5.291*cos(.012),-512.899+5.291*sin(.012),a);
    for(let k=0;k<7;k++){
      const u=-117.11+k*6.105;
      for(const j of [0,1]){
        const y=2.106+j*3.522;
        b(u,y-.003,.039,6.109,3.553,.143,j?milk:rose);
        b(u,y,.138,6.1,1.39,.068,j?rose:0xb06d60);
        for(const q of [-1.353,1.353]){
          b(u+q,y,.182,2.12,1.12,.038,0x4a555a,glass);
          b(u+q,y,.213,.052,1.12,.028,alu);
          if(!j)for(let i=0;i<8;i++)b(u+q-.899+i*.254,y,.222,.026,1.081,.041,ironwork);
        }
      }
      b(u+2.946,3.84,.152,.214,7.46,.29,porcelain);
      b(u,3.552,.291,6.107,.156,.795,milk,mat,true);
      b(u,7.38,.138,6.107,.177,.469,milk,mat,true);
      b(u,.222,.068,6.107,.365,.148,stoneGrey);
    }
    // Drainage and parking strip now meet the curb. Keep the old rows of trunks.
    flat(-168.7,-415.25,3.18,49.68,0x898a8c,.154,asphalt);
    flat(-166.08,-415.25,2.08,49.68,0x87868a,.107,asphalt);
    flat(-171.739,-415.25,2.913,49.68,0xae8474,.142);
    for(let i=0;i<12;i++)line(-168.71,-392.42-i*4.09,.103,1.34,0xe5cf91,.165);
    for(const x of [-170.155,-167.2])line(x,-415.25,.094,49.64,offwhite,.165);
    for(let i=0;i<19;i++)line(-171.79,-391.72-2.57*i,2.59,.043,0x916d62,.151);
    for(const z of [-397.7,-404.3,-412.7,-421.7,-430.86])shrubsAt(-172.73,z,.78,4.15,.71);
    for(const z of [-403.4,-422.5]){
      if(free(-170.68,z,.46,.46)){
        blueLamp(-170.68,z,PI/2);wall(-170.68,z,.23,.23);
      }
    }
  }
  function courtStreet(){
    // 01 01:20–01:35. A cutout plane follows each straight fence run.
    // One repeated mesh pattern serves both courts and leaves all four 4.50 m gaps intact.
    const meshMap=texture(128,128,ctx=>{
      ctx.strokeStyle='#f7f6e9';ctx.lineWidth=1.62;
      for(let k=-5;k<=9;k++)for(const s of sides){
        ctx.beginPath();ctx.moveTo(k*32,0);ctx.lineTo(k*32+s*128,128);ctx.stroke();
      }
    });
    meshMap.wrapS=meshMap.wrapT=T.RepeatWrapping;meshMap.repeat.set(8,6);
    const meshMat=new T.MeshLambertMaterial({map:meshMap,side:T.DoubleSide,alphaTest:.345});
    function wire(x,z,w,yaw){
      const n=Math.round(w/4.81);
      for(let j=0;j<n;j++){
        const f=w*((j+.5)/n-.5);
        instance('tile',x+f*cos(yaw),1.993,z-f*sin(yaw),w/n,3.39,1,0x25362e,0,yaw,0,meshMat,false);
      }
    }
    for(const x of [-139.5,-68.5])for(const s of sides){
      wire(x+24.91*s,-468,37.69,PI/2);
      const edge=-468+s*18.85;
      for(const k of sides){
        wire(x+k*13.52,edge,22.54,0);
        // The camera looks down both sides of the court. Thin plantings inside
        // the old planter strips make the mesh stand out without closing the gates.
        for(let j=0;j<20;j++){
          const u=x+k*(3.53+j*1.055),z=edge+s*.61;
          instance('rock',u,.233,z,1.26,rand(.28,.37),.65,0x44502a,0,j,0,mat,false);
          for(let m=0;m<4;m++)instance('tile',u-.329+m*.23,.481,z,1.36,.764,1,
            pick(shrubs),-.91,j+m*1.22,.12,sprays[0],false);
        }
      }
      const road=-468+s*26;
      flat(x,road-.448*s,50.78,5.368,0x8b8c90,.141,asphalt);
      line(x,road-2.737*s,50.77,.109,offwhite,.153);
      line(x,road+1.924*s,50.77,.092,0xd4baa0,.153);
      for(let j=-5;j<=5;j++)if(j)line(x+j*4.306,road-.124*s,1.29,.094,0xe1ce97,.153);
      for(const k of sides){
        const p=x+k*13.7;
        for(let j=0;j<6;j++){
          const u=p-9.37+j*3.768;
          line(u,road-1.71*s,.074,1.8,0xc7c2ac,.154);
        }
        for(const off of [-5.9,.11,6.14]){
          const u=p+off,z=road-1.566*s;
          if(free(u,z,4.93,1.93))streetCar(u,z,PI/2+.02);
        }
      }
    }
    for(const z of [-442,-494]){
      for(const [u,w] of [[-168.58,7.36],[-112,4],[-97.28,6.013],[-40.42,4.13]])
        flat(u,z,w,4.63,0x8b8c8e,.119,asphalt);
    }
    // 01 01:35. Keep the cabinet at the residential end of the lane, away from the open courts.
    for(const z of [-504.56,-511.39,-526.08,-532.26]){
      if(!free(-96.26,z,1.36,4.48))continue;
      const b=face(-96.26,z,-PI/2);
      b(0,1.074,0,4.132,1.947,.7,0x264779);
      b(0,2.431,.179,4.429,.139,1.35,0x394145,mat,true);
      for(const side of sides)b(2.019*side,1.32,-.32,.069,2.263,.066,ironwork);
      for(let i=0;i<8;i++){
        const u=(i-3.5)*.511;
        b(u,1.076,.357,.484,1.813,.032,i===4?ironwork:0x375b93);
        if(i===4)b(u,1.38,.403,.348,.479,.05,0x192230);
        else for(let j=0;j<6;j++)b(u,.451+j*.245,.381,.476,.024,.028,0x284570);
      }
      wall(-96.26,z,.77,4.13);break;
    }
    for(const [z,Z] of [[-391,-435],[-446,-489],[-501,-533]]){
      // Weathered pink brick shoulders instead of the old red panels with wide white joints.
      flat(-100.35,(z+Z)/2,2.261,z-Z,0x9e766e,.168);
      for(let v=z-.64;v>Z;v-=1.46)line(-100.35,v,2.21,.023,0x806461,.174);
      for(let v=z-2.5;v>Z;v-=7.45)shrubsAt(-96.47,v,.88,4.81,.7);
    }
    for(const z of [-506.12,-515.38,-524.83,-534.7,-551.2,-561.1,-570.4])plant(-103.18,z,13.4);
    for(const x of [-78,-71.6,-64.2,-38.5,-32.38]){
      plant(x,-588.25,12.7);shrubsAt(x,-591.16,4.94,.84,.77);
    }
    // Long view from the red walk towards the west stand. Preserve the main crossing and parking.
    for(const x of [-89,-80,-70,-60,-50,-43,-28,-18,-8,4,14,24,32]){
      shrubsAt(x,-383.39,5.67,1.11,.74);
      plant(x+2.16,-391.97,11.2);
    }
    for(const x of [-79.1,-57.43,-24,12])scooters(x,-383.74,5);
    flat(81.8,-382.886,86,2.352,0x888989,.129,asphalt);
    line(81.8,-384.011,86,.078,offwhite,.137);
    for(const x of [42,52,64,76,84,96,108,122]){
      if(free(x,-382.95,4.93,1.95))streetCar(x,-382.95,PI/2+.035);
      for(const s of sides)line(x+s*2.634,-382.891,.082,2.29,offwhite,.14);
      if(x<122)shrubsAt(x+3.924,-382.926,1.338,.835,.68);
    }
  }
  function foodStreet(){
    // 06 00:02. Badges, split-level shelving, pull rods and glass already exist.
    // Attach the drip edge to the roof beam. Do not cover the raised bilingual wordmark.
    const b=face(-143,-364,PI);
    b(0,4.405,2.461,57.97,.102,.093,alu);
    for(let i=0;i<43;i++)b(-28.883+1.371*i,4.084,1.187,.137,.146,2.579,milk);
    for(let j=-7;j<=7;j++){
      const u=j*3.88;
      b(u+1.82,18.17,1.292,.307,27.227,.079,0xdad8ce);
      for(let k=0;k<9;k++){
        const y=6.091+3.036*k;
        b(u,y-.45,1.196,3.347,.078,.071,0xbac3c3);
        b(u,y+1.319,.758,3.37,.128,1.186,0xd1d3ce);
        if(j%3===0&&!(k%2)){
          b(u+1.01,y,.476,.722,.574,.415,milk);
          for(let n=0;n<4;n++)b(u+1.01,y-.142+n*.094,.698,.565,.051,.041,0x767e80);
        }
      }
    }
    for(const u of [.94,1.65,2.39,3.22,4.31]){
      b(u,.547,1.202,.104,.092,.105,0x4d5351);
      b(u,.741,1.218,.049,.32,.041,alu);
    }
    // Return trolley and crate rack occupy space even where the platform slopes.
    wall(-145.81,-364.908,3.87,.78);
    for(let i=-30;i<=30;i++)line(-143+i*.53,-367.956,.013,2.739,0x9d9789,.152);
    for(let i=0;i<6;i++)line(-143,-366.665-i*.518,32,.013,0x9d9789,.154);
    // Keep glass-fronted entrance, rear dogleg and crossing open.
    for(const [z,Z] of [[-349.86,-360.91],[-334.4,-344.79],[-324.9,-332.9]]){
      flat(-103.64,(z+Z)/2,2.294,z-Z,0xaa8177,.132);
      for(let v=z-.62;v>Z;v-=1.55)line(-103.64,v,2.235,.034,0x84665c,.142);
      if(z>-334)shrubsAt(-101.76,(z+Z)/2,1.02,(z-Z)*.67,.74);
      plant(-101.84,Z-1.12,12.67);
    }
    for(const z of [-356.22,-338.81,-328.07]){
      shrubsAt(-112.21,z,.84,2.78,.84);
      if(free(-109.2,z,1.98,4.89))streetCar(-109.2,z,.024);
    }
    shrubsAt(-127.23,-322.35,4.88,.82,.69);
    for(const x of [-148.24,-127.82]){
      shrubsAt(x,-260.34,5.83,.99,.76);plant(x,-261.68,11.73);
    }
    for(const x of [-173,-164,-155,-137,-125]){
      shrubsAt(x,-371,4.28,.9,.65);
    }
  }
  function entranceAndLibrary(){
    // 01 06:49 and 02 00:26. Preserve a clear 3.9 m central passage,
    // and a second accessible lane between each pair of steel pedestals.
    flat(0,15.13,10.46,42.86,0x898a8d,.128,asphalt);
    flat(0,-3.12,16.9,6.46,0x898b8c,.133,asphalt);
    for(const s of sides){
      line(s*4.97,18.28,.121,36.45,offwhite,.139);
      for(const x of [2.16,4.44]){
        if(!free(s*x,7.38,.483,2.15))continue;
        const b=face(s*x,7.38,0);
        b(0,.636,0,.392,1.018,1.852,0x8d9492,mat,true);
        b(0,.231,0,.414,.197,1.868,ironwork);
        b(0,1.138,0,.426,.093,1.891,ironwork);
        b(0,.77,.932,.326,.466,.032,0x123e7e);
        b(0,1.111,.962,.316,.04,.033,0x31a775);
        b(0,1.32,.684,.066,.31,.091,0x6f7677);
        b(0,1.61,.683,.302,.409,.126,ironwork);
        b(0,1.614,.758,.234,.31,.04,0x86adc1,glass);
        for(const y of [.644,.956])b(0,y,.957,.194,.026,.032,milk);
        sign('入口',s*x,.763,8.354,.278,.149,'#f2f4f6','SimHei');
        // Wings stowed against the chassis, so the indicated passage is continuous.
        const k=x<3?1:-1;
        b(k*s*.231,.848,.151,.048,.294,.821,0x254680);
        wall(s*x,7.38,.495,1.91);
      }
      if(free(s*6.646,7.33,.769,2.01)){
        box(s*6.646,2,7.33,.142,3.89,.16,ironwork);
        box(s*6.646,3.93,7.33,1.14,.133,2.08,ironwork);
        box(s*6.646,2.261,8.148,1.839,.474,.074,0x1e3a65);
        box(s*6.646,2.31,7.73,.07,.082,.85,ironwork);
        sign(s===1?'一人一闸':'下车推行',s*6.646,2.263,8.191,1.54,.322,'#e7ece8','SimHei');
        wall(s*6.646,7.33,.31,.32);
      }
      for(const z of [1.03,3.39,11.676,14.96]){
        if(free(s*4.72,z,.58,.58)){bollard(s*4.72,z);wall(s*4.72,z,.407,.407)}
      }
      for(const z of [2.49,12.72]){
        plant(s*9.68,z,13.16);
        shrubsAt(s*8.16,z,1.62,4.17,.77);
      }
      // South pool loop and the narrow shaded stone path on the west side of the lawn.
      flat(s*11.556,-20.69,1.705,28.64,0x9d9690,.141);
      line(s*10.746,-20.69,.107,28.64,stoneGrey,.154);
      line(s*12.355,-20.69,.11,28.64,stoneGrey,.154);
      for(let j=0;j<17;j++)line(s*11.556,-7.697-j*1.661,1.533,.046,0x827a71,.15);
      flat(s*26.22,-70.54,14.95,5.935,0x85868b,.139,asphalt);
      line(s*26.22,-73.318,14.92,.114,offwhite,.15);
      scooters(s*25.13-3.13,-66.296,7);
      shrubsAt(s*21.38,-75.45,4.753,1.18,.76);
      for(const z of [-25.8,-40.3,-64.96,-74.19])plant(s*20.51,z,12.75);
      for(const z of [-195.69,-203.86,-224.5,-232.55]){
        const x=s*4.658;
        if(free(x,z,.45,.445)){
          box(x,1.62,z,.168,3.15,.194,0x646b6b);
          box(x,2.57,z,.28,1.183,.215,alu);
          box(x-.109*s,2.57,z,.092,.959,.15,milk,0,glow,false);
          wall(x,z,.213,.22);
        }
        plant(s*5.852,z-2.02,10.27);
      }
      for(const z of [-190.54,-239.88]){
        shrubsAt(s*8.24,z,7.97,.826,.58);
        for(let i=0;i<22;i++)instance('rock',s*(4.053+i*.383),.364,z,.564,.524,.628,
          pick([0x473332,0x703c43,0x543633]),0,i,0,mat,false);
      }
      for(const x of [12.25,16.65]){
        if(free(s*x,-100.139,1.43,1.66)){
          disk(s*x,.457,-100.139,.62,.745,porcelain);
          for(let j=0;j<7;j++)instance('rock',s*x+cos(j*2.4)*.383,1.125+rand(-.08,.31),
            -100.139+sin(j*2.4)*.383,.824,.852,.82,j===3?0x903c4e:pick(shrubs),0,j,0,mat,false);
          wall(s*x,-100.139,1.13,1.13);
        }
      }
    }
    for(let i=-4;i<=4;i++)line(i*.923,17.7,.492,1.434,offwhite,.142);
    // The gate reverses onto a real urban street. Reuse the reserved skyline footprint checks.
    for(const [x,z,w,h,c,i] of [[2,82,34,21.7,0xc4ab95,4],[-32,86,26,18.76,0xb5afa5,5],[34,83,24,20.6,0xbda99c,6]]){
      if(reserveSite(x,z,w,13,4))outsideBlock(x,z,w,13,h,c,true,i);
    }
    for(const [z,d] of [[-197,17.83],[-232,19.68]]){
      flat(0,z,4.945,d,0xad9790,.161);
      for(const s of sides)line(s*2.351,z,.244,d,0xd3d1c8,.173);
      for(let j=1;j<d;j+=1.63)line(0,z-d*.5+j,4.452,.032,0x957f77,.167);
    }
    // 01 04:39–04:55. The library's short return between the first arch
    // and the rounded windows, and the gap across the forecourt in the road layer.
    for(const s of sides){
      const X=3+28.171*s;
      const pier=face(3+28.534*s,-276.499,s*PI/2);
      for(let i=0;i<5;i++){
        pier(0,1.281+i*4.194,.012,4.567,.123,.104,0xbdb8ac);
        for(let j=0;j<2;j++)pier(0,1.418+i*4.194+j*.094,.021,4.572,.033,.059,0x847c70);
      }
      pier(-1.934,10.673,.031,.146,21.282,.141,alu);
      pier(1.934,10.673,.031,.146,21.282,.141,alu);
      box(X,10.72,-274.139,.493,20.852,.106,0xc2c1b9,0,mat,false);
      for(let i=0;i<6;i++)box(X,1.328+3.671*i,-274.066,.53,.056,.057,0x937968,0,mat,false);
      if(s===-1)for(let j=0;j<7;j++){
        const x=-39.951+1.65*j;
        box(x,1.87,-274.152,1.59,1.83,.156,0x4d7069,0,glass,false);
        box(x,1.87,-274.038,.06,1.836,.082,alu,0,mat,false);
        box(x,.842,-274.143,1.647,.293,.21,0x945843,0,mat,false);
      }
      for(const x of [14.47,25.41,34.82]){
        shrubsAt(3+x*s,-257.34,4.54,1.43,.634);
        plant(3+x*s,-243.67,11.2);
      }
    }
    flat(0,-251.41,79.218,8.915,0x85888b,.139,asphalt);
    for(const s of sides)line(0,-251.41+s*4.28,79.195,.11,offwhite,.149);
    for(let i=-5;i<=5;i++)line(i*7.32,-251.41,2.982,.115,0xe3c884,.152);
    for(let i=-3;i<=3;i++)line(1.54+i*.765,-251.41,.364,7.78,offwhite,.159);
    for(const [x,z] of [[-33,-257.023],[-19.32,-245.598],[25.88,-245.61],[36,-256.61]]){
      if(!free(x,z,.47,.47))continue;
      blueLamp(x,z,z< -251?0:PI);
      wall(x,z,.249,.249);
    }
    for(const x of [-35.2,-27.45,-18.48,17.6,28.07,34.82]){
      if(free(x,-248.216,4.964,2.092))streetCar(x,-248.216,PI/2);
    }
  }
  function hallsAndTracks(){
    // 01 08:59–09:27. Attach the high windows to the north face of building 138
    // using the same 0.00718 rad tilt as the original hall, not the adjacent block 140.
    const theta=-.00718;
    const b=face(478.6,-58.995,theta);
    for(let i=0;i<10;i++){
      const u=-38.2+i*7.38;
      b(u,20.94,-38.549,6.69,2.952,.189,0x546c77,glass);
      b(u,22.624,-38.568,7.131,.145,.65,alu,mat,true);
      for(let j=-2;j<=2;j++)b(u+1.307*j,20.94,-38.719,.081,2.943,.19,milk);
      b(u,19.454,-38.57,7.201,.18,.494,alu);
      if(i===5||i===6)continue;
      for(let j=0;j<3;j++){
        const h=6.44+4.231*j;
        b(u,h,-38.632,6.35,2.67,.178,0x546572,glass);
        for(let k=-3;k<=3;k++)b(u,h+k*.371,-38.757,6.433,.085,.269,alu);
      }
      b(u-3.448,9.513,-38.632,.25,18.939,.26,0xd2c8ba);
      b(u,2.158,-38.621,5.859,1.692,.145,0x576c72,glass);
      for(let j=-2;j<=2;j++)b(u+j*1.157,2.158,-38.724,.079,1.684,.098,alu);
      b(u,2.419,-38.748,5.879,.073,.105,milk);
      b(u,1.26,-38.722,5.991,.133,.452,0xa29f96);
    }
    b(-5,.422,-38.644,74.92,.768,.233,0x9c9284);
    b(-5,17.86,-38.648,74.96,.356,.462,0xad7d69);
    // Tall glazed bay with transom rail and the transverse lintel seen through the lobby.
    b(2.39,7.213,-38.662,12.862,13.718,.217,0x40616d,glass);
    for(let i=0;i<8;i++)b(-4.049+i*1.842,7.174,-38.822,.093,13.823,.19,0x877d71);
    for(const y of [4.184,7.624,13.977])b(2.39,y,-38.941,13.243,.376,.712,milk,mat,true);
    b(2.39,4.396,-39.839,13.68,.254,2.61,alu,mat,true);
    b(2.39,.068,-40.27,15.13,.18,3.791,porcelain);
    b(-22.6,.053,-40.327,39.06,.132,3.13,0xa8a49f);
    b(21.4,.053,-40.27,22.869,.132,3.12,0xa8a49f);
    for(const x of [441,449,457,466,493,501,508])shrubsAt(x,-98.636,5.838,1.11,.738);
    // Behind the west grandstand, preserve its existing covered bays and actual track openings.
    for(const x of [499.8,507.1,514.2,523.4])plant(x,-49.53,13.88);
    for(const z of [-31,-22,8,18,57,92.3])plant(418.53,z,14.53);
    for(const z of [-412.6,-421.5,-430.47,-439.32])shrubsAt(39.42,z,1.1,4.88,.68);
  }
  function culture(){
    patina('三组弧形阶梯',[[0x925645,0x866052],[0x643c34,0x604942],[0xc4bfb4,0xbab9b4]]);
    patina('中心环形铺砖',[[0xcbc9c2,0xb8bfc3],[0xb7b7ae,0xa8b0b4],[0xd9997a,0xb08e7e]]);
    patina('坐阶顶外环',[[0x719638,0x76834a],[0xf2efe6,0xd3d3cc],[0xc4bfb4,0xb6b6af],[0xaea99d,0xa2a097]]);
    // Make the gallery approach continuous from the memorial and shade the lawn edge.
    flat(208.77,-318.882,13.117,4.49,0xa39d95,.137);
    flat(202.84,-322.78,2.237,12.175,0xad978d,.131);
    path(202.81,-328.38,208.68,-337.16,2.22,0xb09d92,.141,.16);
    path(194.3,-332.83,202.62,-329.43,2.23,0xb09d92,.132,.157);
    for(const [x,z] of [[195.67,-337.24],[196.59,-328.98],[204.21,-336.44],[211.72,-340.29],
      [219.14,-339.6],[232.57,-337.4],[241.06,-338.03],[251.88,-337.75],[261.92,-336.44]]){
      plant(x,z,rand(12.61,15.36));shrubsAt(x,z+1.3,4.036,.883,.64);
    }
    for(const [x,z] of [[196.2,-335.15],[196.64,-330.46],[211.04,-321.925],[235.61,-339.21]]){
      if(!free(x,z,2.398,.91))continue;
      for(const s of sides)box(x+s*.841,.28,z,.279,.368,.657,stoneGrey);
      for(let j=-2;j<=2;j++)box(x,.493,z+j*.137,2.33,.096,.114,0x7f5741);
      wall(x,z,2.33,.639);
    }
    flat(235.34,-341.56,55.14,2.508,0x999993,.131);
    for(const s of sides)line(235.34,-341.56+s*1.16,55.14,.119,stoneGrey,.139);
    for(let j=0;j<28;j++)line(208.83+j*1.978,-341.56,.036,2.203,0x77776d,.139);
    path(262.34,-341.56,268.406,-341.56,2.31,0x999993,.138,.16);
    for(const x of [246,256,266]){
      line(x,-345.246,9.989,.128,stoneGrey,.165);
      line(x,-344.982,9.989,.117,0x6b645b,.139);
    }
    path(237.13,-318.61,275.38,-318.61,4.128,0x9d9fa0,.152,.185);
    disk(275.38,.072,-318.61,2.082,.17,0x9d9fa0,2.082,mat,false);
    path(275.37,-318.61,289.11,-325.41,3.936,0x9d9fa0,.16,.192);
    // 02 10:47–11:16. The approach turns right of the palms to the foot of the stone stairs.
    for(const s of sides)for(let i=0;i<20;i++){
      const x=241.9+i*2.146,z=-318.61-max(0,x-275.38)*.495+s*2.866;
      if(abs(x-276.4)<1.6||abs(x-258)<1.28||abs(x-247.92)<1.39)continue;
      for(let j=0;j<4;j++){
        const xx=x+j*.519,zz=z-j*(x>275?.242:0);
        const c=s<0&&i%4<2?pick([0x533637,0x654047]):pick([0x788c35,0x7c8b37,0x687932]);
        instance('rock',xx,.279,zz,.896,rand(.452,.565),.704,0x455029,0,i*1.24+j,0,mat,false);
        for(let m=0;m<3;m++)instance('tile',xx,.586,zz,1.358,.939,1,c,-.718,j*1.42+m*1.317,.14,sprays[0],false);
      }
    }
    // Bank outside the west flight. Match each landing height from courtyardHeight.
    const polar=(r,t)=>[313+r*cos(t+.86),-322.5+r*sin(t+.86)];
    for(let i=0;i<24;i++){
      const t=1.865+.485*(i+.5)/24,[x,z]=polar(26.682,t);
      const h=i===7||i===8?2.278:i===15||i===16?1.241:3.314-(i+.5)*3.11/24;
      instance('rock',x,h*.487+.126,z,1.573,h+.557,1.18,0x66723f,0,-t-.86,0,mat,false);
      for(let j=0;j<5;j++){
        const [u,v]=polar(26.681+j*.232,t);
        instance('tile',u,h*(1-j*.138)+.218,v,1.182,1.034,1,pick(shrubs),-.415,i+j,0,sprays[0],false);
      }
      if(i%4===0)wall(x,z,.782,1.716);
    }
    for(let i=0;i<16;i++){
      const h=.619+i*.204,t=1.865;
      const [x,z]=polar(14.378+i*.496,t);
      if(i!==15){
        const [u,v]=polar(14.874+i*.496,t);
        beam([x,h+.116,z],[u,h+.32,v],.137,0xc9c7bb,'box',.371);
      }
    }
    // Plant small crowns into the real 47% grade, maintaining both stair exits.
    for(let i=0;i<46;i++){
      const t=-2.548+i*.096;
      if(abs(t-.26)<.123)continue;
      const r=rand(27.21,31.89),[x,z]=polar(r,t),h=.046+(34.17-r)*.47;
      for(let k=0;k<5;k++){
        const [u,v]=polar(r+k*.278,t);
        instance('rock',u,h-k*.129,v,1.073,rand(.578,.943),1.31,
          pick([0x6d7840,0x757843,0x536333]),0,t+k,0,mat,false);
      }
    }
    for(const t of [1.719,1.84,2.09,-2.47,-2.22,-1.964,-1.489,-1.201,-.924,-.313,.889,1.36]){
      const [x,z]=polar(t>1.865?30.6:33.717,t);
      plant(x,z,rand(13,16.7));
    }
  }
  try{
    dormEnds();courtStreet();foodStreet();entranceAndLibrary();hallsAndTracks();culture();
  }finally{seed=old}
}

;

'use strict';
// 105 navigation, 107 at 01:16, 01:49, 02:54, 03:22–04:32, 03 at 01:20.
// Follow tree belts, paths and roof silhouettes. Survey footage cannot identify individual trees.
const airReview5={trees:0,roofs:0};
function airFifth(){
  seed=107026;
  const cells=new Map(),tileKey=(x,z)=>floor(x/10)*2048+floor(z/10);
  function reserve(x,z,r){
    const key=tileKey(x,z);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push([x,z,r]);
  }
  function free(x,z){
    const key=tileKey(x,z);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      if(cells.get(key+i*2048+j)?.some(([u,v,r])=>(u-x)**2+(v-z)**2<r*r))return false;
    return true;
  }
  const lanes=[...avenues];
  for(const [w,line] of geo.roads)if(w<=3)for(let j=1;j<line.length;j++)lanes.push([...line[j-1],...line[j],w]);
  for(const {type,material,items} of groups.values()){
    if(type!=='shell'&&type!=='bicycleWheel'&&type!=='cone'&&!type.startsWith('tree_'))continue;
    for(const [m] of items){
      const a=m.elements;
      if(type==='cone'){
        if(material===bark&&a[13]-.5*a[5]<.18&&a[5]>2.5)reserve(a[12]-.5*a[4],a[14]-.5*a[6],4.3);
      }else reserve(a[12],a[14],type==='shell'?3.35:type==='bicycleWheel'?1.6:5.5);
    }
  }
  for(const [, ,x,z] of fieldFrames)reserve(x,z,2.6);
  for(const {pose:[x,,z]} of fieldViews)reserve(x,z,3);
  for(const {x,z} of stations)reserve(x,z,3);
  function verge(x,z){
    return lanes.some(([a,b,c,d,w])=>{
      if(x<min(a,c)-w||x>max(a,c)+w||z<min(b,d)-w||z>max(b,d)+w)return false;
      const dx=c-a,dz=d-b,k=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));
      return (a+k*dx-x)**2+(b+k*dz-z)**2<(w/2+1.09)**2;
    });
  }
  function sapling(x,z,h){
    if(Grounds17.reserved(x,z)||!free(x,z)||verge(x,z)||inHouse(x,z,2.05)||againstFence(x,z)||onWater(x,z)||
      solids.some(([a,b,c,d])=>x>=a-.88&&x<=c+.88&&z>=b-.88&&z<=d+.88))return;
    if(x>37&&x<146&&z>-585&&z<-394||x>149&&x<265&&z>-544&&z<-442||
      x>713&&x<818&&z>-551&&z<-479||x>426&&x<533&&z>-56&&z<135||
      x>705&&x<813&&z>-315&&z<-245||x>712&&x<796&&z>-197&&z<-97||
      x>430&&x<501&&z>-173&&z<-107)return;
    if(roofHeights[floor(x+230)+1400*floor(z+715)]>2.5)return;
    reserve(x,z,5.4);airReview5.trees++;
    const dx=rand(-.5,.5),dz=rand(-.5,.5);
    branch(x,-.065,z,x+dx,.75*h,z+dz,h*.036);
    const tips17=Campus16.plant(x,z,h);
    const tone=pick([0x426436,0x526c36,0x4e773c,0x486640,0x678344]);
    for(let j=0;j<5;j++){
      const a=j*2.4+x,w=h*rand(.39,.57),r=j===4?0:h*.212;
      const X=x+dx+cos(a)*r,Z=z+dz+sin(a)*r,Y=h*(j===4?.91:rand(.59,.79));
      if(j%2===0)branch(x+dx*.5,.32*h,z+dz*.5,X,Y,Z,h*.016);
      tips17.limbs.push([null,[X,Y,Z]]);
      instance('tile',X,Y,Z,1.21*w,1.17*w,1,pick([tone,tone,0x63813c]),rand(-.35,.35),a,0,sprays[0],j===4);
      for(let k=0;k<3;k++)instance('tile',X+w*.27*cos(a+k*2),Y+.1*w,Z+w*.27*sin(a+k*2),w,w*.94,1,pick(foliage),rand(-1.26,1.26),a+k*2,.2,sprays[0],false);
    }
    shade(x,z,h*.72,h*.63,.27,.095);
    markAirspace(x-h*.46,z-h*.46,x+h*.46,z+h*.46,h*1.16);
  }
  function belt(x,z,u,v,spacing=8.7,height=13,jitter=1.1){
    const n=Math.ceil(hypot(x-u,z-v)/spacing);
    for(let i=0;i<n;i++){
      const t=(i+.38)/n;
      sapling(mix(x,u,t)+rand(-jitter,jitter),mix(z,v,t)+rand(-jitter,jitter),rand(.8,1.18)*height);
    }
  }
  // Visible borders of the sports grounds and the teaching gardens.
  for(const row of [[39,-588,38,-400],[146,-584,146,-406],[53,-594,162,-577],[154,-555,325,-548],[311,-519,412,-529],
    [362,-68,417,-67],[420,-52,418,124],[405,126,607,147],[542,-61,539,108],[550,91,616,105],[548,54,617,85],
    [528,-82,392,-88],[196,-38,202,-84],[420,-141,428,-243],[669,-179,712,-187],
    [722,-225,804,-228],[710,-242,710,-208],[821,-326,904,-321],[724,-326,810,-325],
    [427,-389,638,-394],[420,-391,420,-517],[659,-393,667,-550],[680,-571,690,-407],
    [700,-472,702,-588],[832,-447,828,-628],[675,-560,816,-565],[735,-408,834,-421],
    [425,-550,653,-561],[447,-572,641,-582],[495,-597,666,-611],[665,-634,848,-674],
    [744,-668,836,-683],[1071,-585,1095,-448],[1085,-575,1110,-478],[858,-691,1036,-679],
    [1024,-213,918,-67],[913,-71,788,109],[889,-112,786,68],[631,118,711,60],
    [76,-102,74,-163],[-51,-98,-51,-171],[-96,-107,-97,-167],[91,-198,91,-244]])belt(...row);
  // North home lanes and the east lake housing courts share the mapped street lines.
  for(const [x,z,u,v,w] of avenues){
    const len=hypot(x-u,z-v);
    if(len<30||!(min(x,u)>815&&min(z,v)<-288||min(x,u)>650&&max(z,v)<-383))continue;
    for(const s of sides){
      const a=(v-z)/len*(w*.5+2.14)*s,b=(x-u)/len*(w*.5+2.14)*s;
      belt(x+a,z+b,u+a,v+b,10.8,11,.53);
    }
  }
  // 160722 at 24:09, east court. Keep the blue sign and the portable
  // red barricade on the paved edge, with the court gate and travel lane open.
  const ax=815.86,az=-326.48;
  disk(ax,1.85,az,.055,3.67,0x848a8b);
  box(ax,2.82,az,.075,1.43,.69,0x245573,0,mat,false);
  for(const s of sides){
    box(ax+.043*s,2.82,az,.016,1.32,.58,0x264566,0,mat,false);
    for(let i=0;i<4;i++)box(ax+.057*s,3.17-.146*i,az,.008,.047,i?.277:.431,0xece6cf,0,mat,false);
  }
  box(ax,.49,az-1.09,.34,.745,1.55,0xa23028);
  box(ax,.882,az-1.09,.21,.096,1.461,0xc24135);
  for(const s of sides){
    box(ax,.19,az-1.09+s*.54,.477,.225,.29,0x9e3324);
    for(let j=-2;j<=2;j++)instance('box',ax+s*.178,.565,az-1.09+j*.244,.021,.243,.108,0xeee7d3,.52,0,0,mat,false);
  }
  wall(ax,az,.135,.137);wall(ax,az-1.09,.434,1.56);
  // Pairs of worn entry paths from the north housing lanes and tree strips along the lawns.
  for(const [x,z,u,v] of [[680,-402,684,-554],[534,-553,537,-578],[563,-551,563,-580],[638,-549,636,-578],
    [820,-431,829,-503],[714,-429,690,-432],[710,-452,687,-452],[417,91,427,91],[415,48,427,48]]){
    if(inHouse((x+u)/2,(z+v)/2,1)||onWater((x+u)/2,(z+v)/2))continue;
    path(x,z,u,v,2.18,0x9a9182,.119);
    path(x,z,u,v,1.91,0xb7aa9b,.13);
  }
  // 105 plan + 107 aerials. Keep the unfilmed south-east yards unlabelled.
  // Use the boundaries of existing access roads, canopy bands and turf.
  const keep=seed;seed=107606;
  const before=airReview5.trees;
  const edgeRoutes=[
    [[680.9,19.77],[698,18],[722,6],[750,-21],[794,-33],[853,-27],[879,-18]],
    [[698,18],[704,46],[710,69],[727,91],[740.98,119.85]],
    [[636.97,-49.42],[672,-49],[709,-38],[750,-21]],
    [[558,61],[594,62],[622,55],[654.54,22.51]]
  ];
  for(const route of edgeRoutes)for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i],w=3.52;
    path(x,z,u,v,w+.42,0xa4a390,.055,.083);
    path(x,z,u,v,w,0x818380,.067,.071);
    disk(x,.018,z,w*.51,.088,0x888784);
    lanes.push([x,z,u,v,w]);
    if(i%2===1)path(x,z,u,v,.065,0xe9dfbd,.075,.01);
  }
  for(const row of [[661,16,657,-29],[678,12,672,-41],[698,7,687,-33],[741,44,721,5],
    [800,69,741,53],[756,81,803,62],[814,55,852,5],[787,7,845,-2],[806,19,788,62],
    [874,-48,813,-52],[852,-39,812,-48],[751,-82,747,-36],[857,-55,906,-120],
    [559,112,628,52],[592,89,639,41],[560,33,625,23],[565,3,624,-8],
    [559,-47,626,-44],[656,-66,759,-71],[728,-118,655,-120],
    [445,-406,632,-404],[442,-519,636,-520],[277,-570,393,-574],
    [529,-601,696,-643],[753,-663,889,-664],[950,-610,1056,-564],
    [923,-603,1043,-545],[963,-345,1095,-427],[992,-437,1101,-459],
    [635,-390,614,-354],[246,-334,252,-292],[91,-234,74,-188]]){
    belt(...row,7.34,13.7,2.37);
  }
  // Dense stands in triangular areas between the fence and approach road.
  for(const [x,z,rx,rz] of [[738,31,15,12],[765,39,16,10],[791,22,15,17],[682,39,11,12],
    [820,-6,16,9],[851,-65,16,14],[586,47,19,8],[597,-22,18,18],[929,-188,20,19],
    [971,-523,24,23],[1034,-408,29,16],[1006,-597,34,14]]){
    for(let j=0;j<21;j++){
      const t=2.4*j,d=sqrt((j+.1)/21);
      sapling(x+rx*d*cos(t),z+rz*d*sin(t),rand(9,17));
    }
  }
  airReview5.sixthTrees=airReview5.trees-before;
  seed=keep;
  // Roof details only above contiguous flat supporting planes of the housing rows.
  const roofSet=new Map();
  for(const mesh of scene.children){
    if(mesh.material!==vertex||mesh.geometry.index)continue;
    const pos=mesh.geometry.attributes.position.array;
    for(let i=0;i<pos.length;i+=9){
      const h=pos[i+1],x=pos[i],z=pos[i+2];
      if(h<12||h>45||h!==pos[i+4]||h!==pos[i+7]||!((z<-407&&x>410)||(x>804&&z<-230)))continue;
      const u=pos[i+3]-x,v=pos[i+5]-z,a=pos[i+6]-x,b=pos[i+8]-z,det=u*b-a*v;
      if(det>=-12)continue;
      const X=(3*x+u+a)/3,Z=(3*z+v+b)/3;
      const k=floor(X/36)*2048+floor(Z/21);
      if(roofSet.has(k)&&roofSet.get(k).h>=h)continue;
      let ok=true;
      for(const dx of [-2.11,2.11])for(const dz of [-1.25,1.25]){
        const s=((X+dx-x)*b-a*(Z+dz-z))/det,t=(u*(Z+dz-z)-(X+dx-x)*v)/det;
        if(s<0||t<0||s+t>1||abs(roofHeights[floor(X+dx+230)+1400*floor(Z+dz+715)]-h)>.12)ok=false;
      }
      if(ok)roofSet.set(k,{x:X,z:Z,h});
    }
  }
  for(const {x,z,h} of roofSet.values()){
    if(airReview5.roofs++%3===0){
      box(x,h+.66,z,3.76,1.32,2.32,0xb9afa1);box(x,h+1.42,z,4,.21,2.46,0x8c8981);
      for(let i=-2;i<=2;i++)box(x,h+.71+.14*i,z+1.17,2.75,.085,.083,0x696860);
    }else{
      box(x,h+.099,z,3.5,.198,2.18,0xa09889);
      for(const s of sides){disk(x+.92*s,h+.81,z,.78,1.23,0xaaa9a4);disk(x+.92*s,h+1.44,z,.83,.085,0x868a88)}
    }
  }
  // Keep the west running lanes round at altitude. Use a continuous surface
  // for the faded striping so distant lane edges do not dissolve into isolated segments.
  const track=new T.MeshLambertMaterial();
  surfaceTrack(track);
  instance('tile',95,.132,-490,95,187,1,0xffffff,-PI/2,0,0,track,false);
  function surfaceTrack(m){
    surface(m,`
      vec2 p=worldPt.xz-vec2(95.,-490.);
      float bend=length(vec2(p.x,max(0.,abs(p.y)-46.)));
      if(bend>47.) discard;
      float noise=texture2D(paving,p*.049).r;
      float speckle=texture2D(turf,p*.155).g;
      vec3 color=vec3(.366,.071,.061)*(.71+.42*noise+.34*speckle);
      if(bend>37.8){
        float f=abs(fract((bend-38.)/1.065+.5)-.5);
        float blur=clamp(fwidth(bend)*.6,.012,.36);
        color=mix(color,vec3(.75,.51,.38),.71*(1.-smoothstep(.035,.056+blur,f))*.06/(.06+blur));
      }
      if(abs(p.x)<35.&&abs(p.y)<52.5){
        float wear=texture2D(paving,p*.008).g;
        color=mix(vec3(.119,.164,.047),vec3(.258,.211,.093),smoothstep(.06,.84,wear+.111*sin(p.y*.27)));
        color*=.76+.37*noise+.39*speckle+.21*(fieldDust(p*.24)-.5);
      }
      diffuseColor.rgb*=color;
    `);
  }
}

;

'use strict';
// Reuse the actual lamp heads. One additive light pool batch and three nearby
// lights instead of a separate permanent light per lamppost.
const NightStreet=(()=>{
  const lights=[],sites=[];
  let pools,halos;
  function init(){
    for(const {material,items} of groups.values()){
      if(material!==glow)continue;
      for(const [m] of items){
        const a=m.elements;
        if(abs(a[13]-6.58)<.02||abs(a[13]-5.14)<.02)sites.push(new V(a[12],a[13],a[14]));
      }
    }
    const tex=document.createElement('canvas');tex.width=tex.height=128;
    const c=tex.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [r,a] of [[0,1],[.3,.79],[.62,.31],[.88,.04],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
    const map=new T.CanvasTexture(tex);
    const soft={map,transparent:true,blending:T.AdditiveBlending,depthWrite:false};
    pools=new T.InstancedMesh(geos.tile,new T.MeshBasicMaterial({...soft,color:0xffb864,opacity:.137}),sites.length);
    const pts=new T.BufferGeometry().setFromPoints(sites);
    halos=new T.Points(pts,new T.PointsMaterial({...soft,color:0xffd899,size:2.3,opacity:.55}));
    for(const [i,p] of sites.entries()){
      dummy.position.set(p.x,campusFloor(p.x,p.z)+.023,p.z);
      dummy.rotation.set(-PI/2,0,0);dummy.scale.set(11,12.4,1);dummy.updateMatrix();
      pools.setMatrixAt(i,dummy.matrix);
    }
    scene.add(pools,halos);pools.visible=halos.visible=false;
    for(let i=0;i<3;i++){
      const l=new T.PointLight(0xffd092,0,15,2);scene.add(l);lights.push(l);
    }
  }
  function tick(){
    if(!pools)return;
    const active=evening===2;
    pools.visible=halos.visible=active;
    for(const light of lights)light.visible=active;
    if(!active)return
    const close=[];
    for(const p of sites){
      const d=p.distanceToSquared(camera.position);
      if(d<52**2)close.push([d,p]);
    }
    close.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<lights.length;i++){
      const light=lights[i],pair=close[i];
      light.intensity=pair?69*clamp(1-pair[0]/2400):0;
      if(pair){light.position.copy(pair[1]);light.position.y-=.65}
    }
  }
  return {init,tick};
})();

;

'use strict';
// The navigation datum is a step height, not the top of every road tile.
// Index horizontal paving once. Always query the surface at both real wheel hubs.
const floorGrid=new Map();
function indexFloor(){
  for(const {type,material,items} of groups.values()){
    if(type!=='box'&&type!=='cyl')continue;
    for(const [m] of items){
      const a=m.elements,y=a[13]+abs(a[5])*.5;
      if(y<-.05||y>.29||abs(a[1])+abs(a[9])>.002||a[5]>.37)continue;
      const w=hypot(a[0],a[2])/2,d=hypot(a[8],a[10])/2;
      if(min(w,d)<.088||w*d<.097)continue;
      const x=a[12],z=a[14],u=a[0]/(2*w),v=a[2]/(2*w);
      const X=abs(u)*w+abs(v)*d,Z=abs(v)*w+abs(u)*d;
      const slab={x,z,y,u,v,w,d,round:type==='cyl'};
      for(let i=floor((x-X)/8);i<=floor((x+X)/8);i++)
        for(let j=floor((z-Z)/8);j<=floor((z+Z)/8);j++){
          const key=i*2048+j;
          if(!floorGrid.has(key))floorGrid.set(key,[]);
          floorGrid.get(key).push(slab);
        }
    }
  }
}
function campusFloor(x,z){
  const grade=groundHeight(x,z);
  if(abs(x-546)<2.6&&abs(z+354)<=20)return grade;
  if(abs(x-546)<2.35&&abs(z+354)>20&&abs(z+354)<23)return .18-.014*clamp((abs(z+354)-22)/1.5);
  if(grade>.025)return grade+.071;
  let y=-.055;
  const tiles=floorGrid.get(floor(x/8)*2048+floor(z/8));
  if(tiles)for(const p of tiles){
    if(y>=p.y)continue;
    const dx=x-p.x,dz=z-p.z,a=abs(p.u*dx+p.v*dz),b=abs(p.u*dz-p.v*dx);
    if(a<=p.w&&b<=p.d&&(!p.round||(a/p.w)**2+(b/p.d)**2<=1))y=p.y;
  }
  if(abs(x)<57&&abs(z-northGateCenter(x))<6.32)y=max(y,mix(.16,.064,clamp((abs(x)-34)/23)));
  if(hypot(x-478,max(0,abs(z-39)-46))<47||Site17.field(x,z))y=max(y,.161);
  if(hypot(x-95,max(0,abs(z+490)-46))<47)y=max(y,.133);
  if(abs(x-800)<16&&abs(z+508)<25)y=max(y,.163);
  // Areas authored as one-off mesh aprons use the original street level.
  if(y<0&&onPath(x,z))y=.063;
  return max(y,grade>0?grade+.071:-.055);
}
function wheelSupport(x,z,yaw,scale,steer){
  const sx=sin(yaw),sz=-cos(yaw),angle=-steer*.25;
  const front=.49+.096*cos(angle),side=.096*sin(angle);
  if(abs(x-546)<2.2&&abs(z+354)<21.1){
    // Rotate both axle offsets around the frame origin. Fit the tyre envelope
    // against the curve, including the flat apron where the wheel straddles the join.
    let pitch=0,a=0,b=0;
    function contact(d,lateral){
      const along=(d*cos(pitch)+.342*sin(pitch))*scale;
      const hubZ=z+sz*along-sx*lateral*scale, radius=.337*scale;
      let h=-Infinity;
      for(let i=-6;i<=6;i++){
        const t=i*.055, q=abs(hubZ+sz*radius*t+354);
        h=max(h,.18+3.08*max(0,1-(q/20)**2)+radius*sqrt(1-t*t));
      }
      return h;
    }
    for(let j=0;j<5;j++){
      a=contact(front,side);b=contact(-.565,0);
      pitch=Math.asin(clamp((b-a)/((front+.565)*scale),-.34,.34));
    }
    return {pitch,y:a+scale*(front*sin(pitch)-.342*cos(pitch))+.001};
  }
  const top=campusFloor(x+scale*(sx*front+sz*side),z+scale*(sz*front-sx*side));
  const rear=campusFloor(x-scale*.565*sx,z-scale*.565*sz);
  const slope=clamp((top-rear)/((front+.565)*scale),-.28,.28);
  const pitch=-Math.atan(slope);
  const hub=.342*scale*cos(pitch);
  const y=max(top-front*scale*sin(-pitch),rear+.565*scale*sin(-pitch))+.338*scale-hub+.003;
  return {pitch,y};
}

;

'use strict';
// A walking lane belongs to one person, independently of where the camera looks.
// Sample lanes after the final vehicle, fence and tree indices are available.
const Crowd=(()=>{
  const near=[],tracks=[];
  function gap2(x,z,t){
    const u=clamp((x-t.x)*t.tx+(z-t.z)*t.tz,0,t.d);
    return (x-t.x-u*t.tx)**2+(z-t.z-u*t.tz)**2;
  }
  function fit(p){
    const ox=p.x,oz=p.z,tx=(p.x2-ox)/p.d,tz=(p.z2-oz)/p.d,n=Math.ceil(p.d/.078);
    const local=tracks.filter(t=>gap2(ox,oz,t)<(p.d+10)**2);
    let best=null;
    for(let j=0;j<=32;j++){
      const shift=Math.ceil(j/2)*.53*(j%2?1:-1);
      if(best&&best.score>=p.d-abs(shift)*1.38)break;
      const x=ox-tz*shift,z=oz+tx*shift;
      let start=0,last=0;
      for(let i=0;i<=n+1;i++){
        const k=p.d*i/n,u=x+k*tx,v=z+k*tz;
        const valid=i<=n&&!blocked(u,v,.054)&&!residenceGate.blocks(u,v)&&
          local.every(t=>gap2(u,v,t)>.94**2)&&(!i||i===start||abs(groundHeight(u,v)-last)<.17);
        if(valid){last=groundHeight(u,v);continue}
        const len=(i-start-1)*p.d/n,score=len-abs(shift)*1.38;
        if(len>0&&(!best||score>best.score))best={score,x:x+tx*start*p.d/n,z:z+tz*start*p.d/n,d:len};
        start=i+1;
      }
    }
    if(!best)throw Error('没有行人通路 '+ox+','+oz);
    const {x,z,d}=best;
    const q=p.phase/p.d*d;
    Object.assign(p,{x,z,d,x2:x+d*tx,z2:z+d*tz,tx,tz,at:min(q,2*d-q),dir:q>d?-1:1,
      phase:q,offset:0,step:q,side:0,near:false});
    p.px=x+p.at*tx;p.pz=z+p.at*tz;
    p.root.rotation.y=Math.atan2(tx,tz)+(q>d?PI:0);
    tracks.push(p);
  }
  function init(){
    for(const p of [...pedestrians].sort((a,b)=>Number(!!a.speed)-Number(!!b.speed)))fit(p);
    tick(0);
  }
  function range(x,z,px,pz,bike=ride.active,heading=ride.heading){
    if(Garage.active)return Garage.distance2(x,z,Garage.active.h,px,pz);
    let u=px-x,v=pz-z;
    if(bike){
      const a=sin(heading),b=-cos(heading),t=clamp(a*u+b*v,-.66,.68);
      u-=a*t;v-=b*t;
    }
    return u*u+v*v;
  }
  function open(x,z,bike=false,heading=ride.heading){
    if(!Traffic7.open(x,z,bike,heading))return false;
    for(const p of near)if(range(x,z,p.px,p.pz,bike,heading)<.755**2)return false;
    return true;
  }
  function lens(x,y,z){
    for(const p of near)if((x-p.px)**2+(z-p.pz)**2<.47**2&&y<groundHeight(p.px,p.pz)+2.02)return true;
    return false;
  }
  function safe(p,x,z){
    if(Traffic7.contact(x,z,.59)||blocked(x,z,.04)||residenceGate.blocks(x,z)||!gradeAllowed(p.px,p.pz,x,z,0,true))return false;
    for(const b of tracks){
      if(p===b||abs(b.px-x)>1.1||abs(b.pz-z)>1.1)continue;
      if((b.px-x)**2+(b.pz-z)**2<.776**2)return false;
    }
    return true;
  }
  function forward(p,ds){
    let at=p.at+ds*p.dir;
    if(at>p.d||at<0){at=at<0?-at:2*p.d-at;p.dir=-p.dir}
    return at;
  }
  function advance(p,dt,vx,vz){
    const ds=dt*p.speed,at=forward(p,ds);
    const ox=p.px,oz=p.pz,dx=ox-hero.x,dz=oz-hero.z;
    const ux=vx-p.dir*p.tx*p.speed,uz=vz-p.dir*p.tz*p.speed;
    const t=clamp((dx*ux+dz*uz)/(ux*ux+uz*uz||1),0,1.06);
    const landing=flightState.transition?.to===0;
    const dest=landing?flightState.transition.route?.ground||hero:hero;
    const predicted=range(dest.x+vx*t,dest.z+vz*t,ox+p.dir*p.tx*p.speed*t,oz+p.dir*p.tz*p.speed*t);
    const lane=range(dest.x+vx*t,dest.z+vz*t,ox+p.offset*p.tz+p.dir*p.tx*p.speed*t,oz-p.offset*p.tx+p.dir*p.tz*p.speed*t);
    const gap=range(dest.x,dest.z,ox,oz);
    const risk=(hero.alt<2.2||landing)&&(min(predicted,lane)<1.32**2||gap<1.12**2||landing&&range(dest.x,dest.z,ox,oz)<2.2**2);
    if(risk){
      // Choose a consistent side for the whole encounter. Check for a wall on that side first.
      if(!p.side){
        p.side=dx*(-p.tz)+dz*p.tx>=0?1:-1;
        for(let r=.24;r<1.25;r+=.24)if(!safe(p,ox-p.side*r*p.tz,oz+p.side*r*p.tx)){p.side*=-1;break}
      }
      p.wait=.46;
    }else if((p.wait-=dt)<=0)p.side=0;
    const relative=(dest.z-p.z)*p.tx-(dest.x-p.x)*p.tz;
    // Clear the player's projected line, including a runner just outside our original lane.
    let target=p.side?clamp(relative+p.side*(Garage.active?2.64:1.32),-2.95,2.95):0;
    const sideStep=dt*(p.side?2.14:1.24);
    const off=p.offset+clamp(target-p.offset,-sideStep,sideStep);
    function attempt(k,h){
      const x=p.x+k*p.tx-h*p.tz,z=p.z+k*p.tz+h*p.tx;
      if((hero.alt<2.2||landing)&&range(dest.x,dest.z,x,z)<.765**2&&range(dest.x,dest.z,x,z)<=range(dest.x,dest.z,ox,oz))return false;
      if(hypot(x-ox,z-oz)<1e-8||!safe(p,x,z))return false;
      p.at=k;p.offset=h;p.px=x;p.pz=z;return true;
    }
    // At a pinch point, step away from the actual incoming direction rather
    // than wait indefinitely at the lateral lane limit. Keep the same speed cap.
    if(risk&&gap<1.18**2){
      let best=null,score=-Infinity;
      for(let j=0;j<16;j++){
        const angle=j*PI/8;
        const k=clamp(p.at+2.12*dt*cos(angle),0,p.d),h=clamp(p.offset+2.12*dt*sin(angle),-3,3);
        const x=p.x+k*p.tx-h*p.tz,z=p.z+k*p.tz+h*p.tx;
        const gain=range(dest.x,dest.z,x,z)-gap;
        if(gain<-.0001||!safe(p,x,z))continue;
        const sideways=abs(vz*(x-dest.x)-vx*(z-dest.z))/(hypot(vx,vz)||1);
        const value=gain+sideways*2.9+.1*p.side*(h-p.offset);
        if(value>score){score=value;best=[k,h]}
      }
      if(best&&attempt(...best)){
        p.step+=hypot(p.px-ox,p.pz-oz);
        if(abs(p.offset-relative)>.13)p.side=Math.sign(p.offset-relative);
        return;
      }
    }
    if(!attempt(at,off)&&!attempt(p.at,off)&&!attempt(at,p.offset)){
      if(p.side&&abs(p.offset)<.15)p.side*=-1;
      if(p.speed&&(p.stuck=(p.stuck||0)+dt)>.28){p.dir*=-1;p.stuck=0}
    }else p.stuck=0;
    p.step+=hypot(p.px-ox,p.pz-oz);
  }
  function tick(dt){
    near.length=0;
    const vx=ride.active?sin(ride.heading)*ride.speed:motion.velocity.x;
    const vz=ride.active?-cos(ride.heading)*ride.speed:motion.velocity.z;
    for(const p of tracks){
      const close=abs(p.px-hero.x)<22&&abs(p.pz-hero.z)<22;
      if(close)near.push(p);
      if(close||p.offset||p.side||Traffic7.near(p.px,p.pz)||Garage.moved.some(c=>abs(c.x-p.px)<4&&abs(c.z-p.pz)<4)){
        for(let left=dt;left>1e-8;left-=.04)advance(p,min(.04,left),vx,vz);
      }else{
        const ds=dt*p.speed;p.at=forward(p,ds);
        p.px=p.x+p.at*p.tx;p.pz=p.z+p.at*p.tz;p.step+=ds;
      }
    }
  }
  // Only used for a discontinuous arrival (map, camera station or landing).
  function arrive(){
    Traffic7.arrival(hero.x,hero.z);tick(0);
    for(const p of near){
      if(range(hero.x,hero.z,p.px,p.pz)>=.8**2)continue;
      for(let r=.84;r<5;r+=.23){
        let found=false;
        for(const dir of [1,-1]){
          const k=clamp(p.at+dir*r,0,p.d),x=p.x+k*p.tx,z=p.z+k*p.tz;
          if(range(hero.x,hero.z,x,z)<.8**2||!safe(p,x,z))continue;
          Object.assign(p,{at:k,px:x,pz:z,offset:0,dir});found=true;break;
        }
        if(found)break;
      }
    }
  }
  return {init,tick,open,lens,arrive};
})();
function passers(t){
  for(const p of pedestrians){
    const {root,legs,arms,speed,px:x,pz:z}=p;
    if(x==null)continue;
    const a=p.step*4.52;
    root.position.set(x,campusFloor(x,z)+.019*root.scale.y+(speed?.012*cos(2*a):0),z);
    root.visible=root.position.distanceToSquared(camera.position)<96*96;
    if(!root.visible)continue;
    const dy=Math.atan2(p.tx,p.tz)+(p.dir<0?PI:0)-root.rotation.y;
    root.rotation.y+=Math.atan2(sin(dy),cos(dy))*.29;
    if(!speed)continue;
    for(let i=0;i<2;i++){
      const b=a+PI*i;
      legs[i][0].rotation.x=.391*sin(b)-.134;
      legs[i][1].rotation.x=.115+.616*max(0,cos(b));
      arms[i].rotation.x=-.342*sin(b)+.08;
    }
  }
}

;

'use strict';
const Wardrobe=(()=>{
  const outfits=[
    ['阿行','校园夹克','',1,0x215755,0xffefcf,0x334863,0xeee7ce],
    ['奶团','小熊奶娃','male-d',.53,0xfaab6d,0xffedd0,0xb96543,0xf9eabb],
    ['小桃','双丸子 · 花朵包','female-b',.90,0xea8a94,0xfff0db,0x903d57,0xffedaa],
    ['沐晴','高马尾 · 网球服','female-a',.94,0x778dda,0xe9f0fc,0x273e73,0x9de9de],
    ['知夏','长发 · 学院风','female-e',.92,0x35577e,0xefeee6,0x202e4a,0xbc4858],
    ['栗子','卷发 · 牛仔背带','female-f',.87,0xe8a142,0xfbf0d4,0x335571,0xffda85],
    ['青柠','发带 · 运动套装','female-c',.91,0x45998f,0xffe9ce,0x215751,0xe7f49e],
    ['小满','发髻 · 海风裙','female-d',.89,0x72a7c1,0xfaf3df,0x284763,0xffbc63],
    ['阿远','圆镜 · 旅行背包','male-e',.98,0x87573e,0xe1cba6,0x334341,0x94b180],
    ['青禾','轻装漫步','',.94],['林川','休闲日常','',.98]
  ];
  const models17=[],storage='shipai-person-1',sets=[],portraits=[],headMat=new T.MeshLambertMaterial({vertexColors:true});
  const skirt=new T.CylinderGeometry(.164,.26,.29,16),band=new T.CylinderGeometry(.248,.258,.037,16);
  const hat=new T.SphereGeometry(.5,16,10,0,TAU,0,PI*.53);
  let selected=0,rig,pack,defaults;
  const matCache=new Map();
  function color(c){
    if(!matCache.has(c))matCache.set(c,new T.MeshLambertMaterial({color:c}));
    return matCache.get(c);
  }
  function variant(i){
    const [,,name,,tone,cream,hem,detail]=outfits[i],{root,part,oval}=rig;
    const tiny=i===1;
    const holder=new T.Group();holder.name='装束 · '+outfits[i][0];root.add(holder);
    const box=(c,x,y,z,w,h,d)=>part(geos.box,c,x,y,z,w,h,d,holder);
    const ball=(c,x,y,z,w,h,d)=>oval(c,x,y,z,w,h,d,holder);
    const head=new T.Mesh(models['character-'+name],headMat);
    const f=tiny?1.94:.98;
    head.scale.set(f,f,f);head.position.set(0,1.45-.34325*f,0);holder.add(head);
    if(tiny){
      part(hat,tone,0,1.96,-.036,.984,.97,.953,holder);
      ball(tone,0,1.878,-.184,.978,.887,.738);
      ball(cream,0,1.157,0,.565,.516,.428);
      for(const s of sides){
        ball(tone,.357*s,2.32,-.042,.302,.297,.204);
        ball(cream,.357*s,2.32,.01,.184,.19,.147);
        ball(0xf08d76,.236*s,1.653,.375,.115,.052,.046);
      }
      ball(cream,0,1.562,.405,.25,.182,.061);
      ball(0xe28d62,0,1.56,.448,.116,.105,.081);
      ball(cream,0,1.252,.15,.376,.385,.082);
      ball(hem,0,1.278,.199,.066,.071,.031);
      for(const s of sides)ball(hem,.068*s,1.312,.19,.073,.079,.032);
      ball(tone,0,.981,0,.52,.478,.455);
    }else{
      if(i===2)for(const side of sides){
        ball(0xbc6339,.183*side,1.766,-.102,.19,.21,.183);
        ball(detail,.167*side,1.763,-.192,.08,.074,.06);
      }
      if(i===3){
        ball(0x241e30,0,1.692,-.245,.167,.385,.137).rotation.x=.28;
        ball(detail,0,1.81,-.226,.184,.069,.134);
      }
      if(i===4)for(const side of sides)ball(0x221f2b,side*.129,1.468,-.152,.161,.412,.148);
      if(i===7)for(const side of sides)ball(detail,.066*side,1.83,-.231,.157,.089,.076).rotation.z=.48*side;
      if([2,3,4,7].includes(i)){
        part(skirt,hem,0,.915,0,1,1,.81,holder);
        part(band,detail,0,.802,0,1,1,.82,holder);
        for(let j=0;j<14;j++){
          const a=j*TAU/14;
          const fold=box(hem,.219*sin(a),.916,.176*cos(a),.057,.284,.016);
          fold.rotation.order='YXZ';fold.rotation.set(-.26,a,0);
        }
        for(const s of sides)ball(cream,s*.067,1.363,.148,.134,.08,.053).rotation.z=s*.5;
        for(const s of sides)ball(detail,.047*s,1.301,.163,.127,.073,.058).rotation.z=.3*s;
        box(detail,0,1.241,.16,.034,.116,.025);
      }else{
        box(hem,0,1.094,.128,.296,.283,.052);
        box(tone,0,1.137,.161,.146,.095,.018);
        for(const s of sides)box(hem,s*.115,1.3,.131,.038,.272,.044).rotation.z=-s*.13;
      }
      if(i===2||i===7){
        const x=.189,y=i===2?1.79:1.72,z=.175;
        for(let a=0;a<5;a++)ball(cream,x+.045*sin(a*1.257),y+.045*cos(a*1.257),z,.06,.061,.049);
        ball(0xffbf54,x,y,z+.02,.063,.057,.066);
      }
    }
    // Soft backpack, straps, snap fasteners and an enamel motif visible in follow view.
    const by=tiny?1.165:1.151;
    ball(tone,0,by,-.19,.421,.441,.258);
    box(tone,0,by-.026,-.203,.309,.288,.196);
    ball(cream,0,by-.058,-.293,.281,.178,.086);
    for(const s of sides){
      ball(tone,s*.141,1.295,.069,.045,.361,.129).rotation.x=-.4;
      ball(tone,s*.142,1.414,-.008,.051,.063,.262);
      if(tiny)ball(tone,s*.151,by+.177,-.239,.124,.119,.087);
    }
    if(i===2||i===7){
      for(let j=0;j<5;j++)ball(tone,.045*sin(j*1.257),by-.052+.046*cos(j*1.257),-.336,.061,.063,.022);
    }else for(const s of sides)ball(hem,.048*s,by-.054,-.34,.028,.036,.017);
    ball(detail,0,by-.069,-.348,.054,.051,.022);
    holder.traverse(o=>o.layers.set(3));return holder;
  }
  function init(parts,original,bag){
    rig=parts;pack=bag;
    defaults=original.map(o=>o.material);
    sets.push(original);
    for(let i=1;i<9;i++)sets.push([variant(i)]);
    let value=9;try{value=Number(localStorage.getItem(storage)??9)}catch{}
    select(outfits[value]?value:0);
  }
  function select(i){
    selected=i;
    rig.root.visible=i<9;
    if(i>=9&&!models17[i]){
      models17[i]=Avatar17.make(i);
      rig.root.parent.add(models17[i].root);
    }
    models17.forEach((m,k)=>m.root.visible=k===i);
    if(i>=9){models17[i].sync(rig);return}
    const [,,,,tone,cream,hem]=outfits[i];
    sets.forEach((set,j)=>set.forEach(o=>o.visible=i===j));
    const {root,legs,arms}=rig;
    root.children.slice(0,3).forEach((o,k)=>{o.visible=true;o.material=i?color(k===2?hem:cream):defaults[k]});
    for(const [thigh,calf] of legs){
      thigh.children[1].material=color(i?hem:0x293c57);
      calf.children[0].material=color(i?[2,3,4,7].includes(i)?cream:hem:0x293c57);
      calf.children[1].material=color(i?tone:0xe1e0d6);
      thigh.children[1].scale.x=thigh.children[1].scale.z=i===1?1.6:1.23;
      calf.children[1].scale.set(i===1?.235:.142,i===1?.215:.123,i===1?.338:.263);
      calf.children[0].scale.x=calf.children[0].scale.z=i===1?1.56:1;
      if(i===1)calf.children[0].material=color(0xffd39a);
    }
    for(const arm of arms){
      arm.children[1].scale.x=arm.children[1].scale.z=i===1?1.62:.98;
      arm.children[0].children[1].scale.set(...(i===1?[.121,.158,.141]:[.068,.132,.08]));
      arm.children[1].material=color(i?tone:0xf1e8d0);
      const skin=color(i===3?0x9f5a44:0xe3ac83);
      arm.children[2].material=arm.children[0].children[0].material=arm.children[0].children[1].material=skin;
    }
  }
  function preview(i){
    if(portraits[i])return portraits[i];
    const old=selected;select(i);
    const model=i>=9?Avatar17.make(i).root:rig.root.clone();select(old);
    model.rotation.set(0,-.38,0);model.position.set(0,0,0);
    model.traverse(o=>{o.layers.set(0);if(o.isGroup&&o!==model){o.rotation.set(0,0,0);o.scale.setScalar(1)}});
    for(const c of model.children.filter(o=>o.isGroup&&abs(o.position.y-1.366)<.001)){
      c.rotation.z=Math.sign(c.position.x)*.16;c.children[0].rotation.x=-.25;
    }
    if(i===1){
      for(const o of model.children)if(o.isGroup&&abs(o.position.y-.913)<.01)o.scale.y=.61;
      else if(o.isGroup&&abs(o.position.y-1.366)<.01)o.scale.set(1.23,.72,1.23);
      model.position.y=-.351;
    }
    const studio=new T.Scene(),l=new T.DirectionalLight(0xfff4e0,2.5);
    studio.background=new T.Color([0xc5ded7,0xf6dcc0,0xf3d1d4,0xcedbf4,0xd8dbea,0xf4ddbb,0xc7dfd3,0xd3e4e6,0xddd6c5,0xdbe8e1,0xe4d8cb][i]);
    l.position.set(-2,4,4);studio.add(model,l,new T.HemisphereLight(0xfffbf6,0xc7ccdb,2.45));
    const y=i===1?1.09:.96,portrait=new T.OrthographicCamera(-y*.95,y*.95,y*1.08,-y*1.08,.1,15);
    portrait.position.set(0,y+.48,6);portrait.lookAt(0,y,0);
    const oldTarget=renderer.getRenderTarget(),target=new T.WebGLRenderTarget(240,270,{samples:4,colorSpace:T.SRGBColorSpace});
    renderer.setRenderTarget(target);renderer.render(studio,portrait);
    const bytes=new Uint8Array(240*270*4);renderer.readRenderTargetPixels(target,0,0,240,270,bytes);
    renderer.setRenderTarget(oldTarget);target.dispose();
    const cv=document.createElement('canvas');cv.width=240;cv.height=270;
    const ctx=cv.getContext('2d'),frame=ctx.createImageData(240,270);
    for(let j=0;j<270;j++)frame.data.set(bytes.subarray(j*960,(j+1)*960),(269-j)*960);
    ctx.putImageData(frame,0,0);
    return portraits[i]=cv.toDataURL();
  }
  function show(){
    panel('wardrobe','选个角色','换装后即可走跑、跳跃或骑车。选择会保存在此浏览器。','SHIPAI  /  角色',
      '<div id="people">'+[9,10,0,1,2,3,4,5,6,7,8].map(i=>{const [name,desc]=outfits[i];return '<button data-person="'+i+'" aria-pressed="'+(selected===i)+'"><img src="'+preview(i)+'" alt=""><strong>'+name+'</strong><small>'+desc+'</small></button>'}).join('')+'</div>');
    document.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{
      select(+b.dataset.person);try{localStorage.setItem(storage,selected)}catch{}
      closePanel();if(started){leavePreview();if(!hero.alt&&!cameraOpen&&!WalkCam.follow)WalkCam.toggle();drawPlayer(0)}
      $('pickName').textContent='角色 · '+outfits[selected][0];toast('已选择 · '+outfits[selected][0]);
    });
  }
  return {init,show,sync(mount){if(selected>=9)models17[selected].sync(rig,mount)},get size(){return outfits[selected][3]},get index(){return selected},get name(){return outfits[selected][0]}};
})();

;

'use strict';
// One gate per lane. The two fans retract into the stainless housings.
// Keep their travel tied to actual distance even on a low frame rate or at 19 m/s.
const residenceGate=(()=>{
  const z=-359.45, gap=1.32, hub=.156;
  const body=new T.MeshPhongMaterial({color:0x202c2b,specular:0x657578,shininess:33});
  const profile=new T.Shape();
  profile.moveTo(-.009,.019);
  profile.lineTo(.212,.013);
  profile.lineTo(.464,.361);
  profile.quadraticCurveTo(.493,.404,.454,.42);
  profile.quadraticCurveTo(.258,.511,-.009,.495);
  profile.closePath();
  const leaf=new T.ExtrudeGeometry(profile,{depth:.033,bevelEnabled:true,bevelSize:.007,bevelThickness:.005,bevelSegments:2,curveSegments:10});
  const lanes=[-155.54,-156.86].map(x=>{
    const blades=[-1,1].map(side=>{
      const blade=new T.Mesh(leaf,body);
      blade.position.set(x-side*(gap/2-hub),.78,z-.016);
      blade.scale.x=side;
      blade.castShadow=false;blade.receiveShadow=true;
      scene.add(blade);
      return {blade,side};
    });
    return {blades,x,open:0,hold:0};
  });
  // Soft pools of reflected green from the three readers on the glazed floor.
  const glowMap=texture(64,96,ctx=>{
    const g=ctx.createRadialGradient(32,48,0,32,48,32);
    g.addColorStop(0,'#00ff79af');g.addColorStop(1,'#00cc5200');ctx.fillStyle=g;ctx.fillRect(0,0,64,96);
  });
  const glowMat=new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.49});
  for(const x of [-157.52,-156.2,-154.88])for(const s of [-1,1]){
    const spot=new T.Mesh(geos.tile,glowMat);spot.position.set(x,.35,z+s*1.02);
    spot.rotation.x=-PI/2;spot.scale.set(1.07,2.79,1);scene.add(spot);
  }
  function tick(dt){
    const eye=hero;
    dt=clamp(dt,0,.125);
    const dist=abs(eye.z-z);
    for(const lane of lanes){
      const dx=abs(eye.x-lane.x);
      const within=started&&!eye.alt&&!ride.active&&dist<2.24&&dx<.64;
      if(within)lane.hold=.46;
      else lane.hold=max(0,lane.hold-dt);
      let open=clamp(lane.open+(within||lane.hold?dt*5.7:-dt*2.45));
      if(within)open=max(open,clamp((2.24-dist)/1.49));
      if(!started||eye.alt||ride.active||dx>8||dist>12)open=lane.hold=0;
      if(open===lane.open)continue;
      lane.open=open;
      const k=open*open*(3-2*open);
      for(const {blade,side} of lane.blades){
        blade.scale.x=side*(1-.991*k);
        blade.scale.y=1-.46*k;
        blade.visible=k<.998;
      }
    }
  }
  return {tick,lanes,blocks(x,p){return abs(p-z)<.16&&lanes.some(l=>abs(x-l.x)<.46&&l.open<.78)}};
})();

;

'use strict';
// Shared broad phase. Keep the exact edge clearances of the existing collision tests.
const collisionCells=new Map(),roadCells=new Map(),landCells=new Map(),edgeCells=new Map();
function groundZone(x,z){
  const k=floor(x/8)*2048+floor(z/8);
  if(landCells.has(k))return landCells.get(k);
  const zone=!walkAreas.some(p=>inside(x,z,p))?0:onWater(x,z)?2:1;
  if(!edgeCells.has(k))landCells.set(k,zone);
  return zone;
}
function collisionIndex(){
  landCells.clear();
  function insert(index,key,r,item){
    const [x,z,u,v]=key;
    for(let a=floor((min(x,u)-r)/8);a<=floor((max(x,u)+r)/8);a++)
      for(let b=floor((min(z,v)-r)/8);b<=floor((max(z,v)+r)/8);b++){
        const k=a*2048+b;
        if(!index.has(k))index.set(k,[]);
        index.get(k).push(item);
      }
  }
  for(const p of [...walkAreas,...geo.water]){
    for(let j=0;j<p.length;j++)insert(edgeCells,[...p[j],...p[(j+1)%p.length]],.001,true);
  }
  for(const e of [...wallIndex,...fenceIndex,...solids]){
    // A narrow cabinet can fit between the two corner samples. Use its complete
    // padded rectangle, including the middle of either short face.
    const p=e[4],rect=p?.length===4&&p.every(([u,v])=>(u===e[0]||u===e[2])&&(v===e[1]||v===e[3]));
    insert(collisionCells,e,.38,rect&&!e.parked?[...e,true]:e);
  }
  for(const e of avenues)insert(roadCells,e,e[4]/2+2,e);
}
function colliderHit(x,z,margin=0,skip=null){
  const list=collisionCells.get(floor(x/8)*2048+floor(z/8));
  if(!list)return false;
  for(const e of list){
    if(e===skip)continue;
    const p=e[4],gap=(p ? .31 : .32)+margin;
    if(x<e[0]-gap||x>e[2]+gap||z<e[1]-gap||z>e[3]+gap)continue;
    if(e.parked){
      if(Garage.distance2(e.parked.x,e.parked.z,e.parked.h,x,z)<Math.max(.01,.272+margin)**2)return true;
      continue;
    }
    if(!p||e[5]||inside(x,z,p)||inside(x-gap,z-gap,p)||inside(x+gap,z-gap,p)||inside(x-gap,z+gap,p)||inside(x+gap,z+gap,p))return true;
  }
  return false;
}
function onPath(x,z){
  if(onBoardwalk(x,z)||abs(x-546)<2.42&&abs(z+354)<24||stairSurface(x,z))return true;
  const list=roadCells.get(floor(x/8)*2048+floor(z/8));
  return list&&list.some(([a,b,c,d,w])=>{
    const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1));
    return (a+u*t-x)**2+(b+v*t-z)**2<(w/2+1.56)**2;
  });
}
const CampusNav=(()=>{
  const gap=2, grid=new Map(),custom=[],links=new Map();
  let active=null,pathsChanged=false;
  const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  function make(x,z){
    return {x,z,y:z,g:0,f:0,cost:onPath(x,z)?1:1.32,
      getCost(p){return dist(p,this)*(p.cost+this.cost)*.5},isWall(){return false}};
  }
  function cell(x,z){
    const key=x*4096+z;
    if(!grid.has(key))grid.set(key,blocked(x,z)?null:make(x,z));
    return grid.get(key);
  }
  // Heights and barriers are checked on the whole segment, including the edges of a diagonal.
  function clear(a,b,spacing=.052){
    const steps=Math.ceil(dist(a,b)/spacing);
    let x=a.x,z=a.z;
    for(let i=1;i<=steps;i++){
      const u=mix(a.x,b.x,i/steps),v=mix(a.z,b.z,i/steps);
      if(blocked(u,v,(a.endpoint||b.endpoint)&&min(i,steps-i)*spacing<.53?0:.042)||!gradeAllowed(x,z,u,v,0,true))return false;
      x=u;z=v;
    }
    return true;
  }
  function near(a,r){
    const out=[];
    for(let x=Math.ceil((a.x-r)/gap)*gap;x<=a.x+r;x+=gap)
      for(let z=Math.ceil((a.z-r)/gap)*gap;z<=a.z+r;z+=gap){
        const b=cell(x,z);if(b&&dist(a,b)<=r&&clear(a,b))out.push(b);
      }
    return out;
  }
  function connect(a,b){
    if(!a||!b||!clear(a,b))return;
    for(const [n,p] of [[a,b],[b,a]]){
      if(!links.has(n))links.set(n,[]);
      links.get(n).push(p);
    }
  }
  function invalidate(){pathsChanged=true}
  function init(){
    pathsChanged=false;grid.clear();custom.length=0;links.clear();
    const southeast=[23.5,25.3,27,29,31,34.1,36].map(r=>[313+r*cos(1.12),-322.5+r*sin(1.12)]);
    const westSteps=Array.from({length:17},(_,i)=>[313+24*cos(3.255-.037*i),-322.5+24*sin(3.255-.037*i)]);
    const aisles=[-1.698,-.113,1.738].map(t=>[12,23.6].map(r=>[313+r*cos(t+.86),-322.5+r*sin(t+.86)]));
    // Parked scooters opposite the old plane trees leave only 0.30 m of
    // latitude for the centre of a walker. A 2 m lattice misses this corridor.
    const corridors=[...Site17.paths,[[122.79,-76.5],[122.79,-62.1]],...hallPaths5(),
      [[-19.4,-348.439],[-15.42,-348.439]],[[12.572,-374],[12.572,-366.75]],
      [[341.32,-43.856],[354.51,-22.371],[359.89,-13.56]],
      [[348.56,-42.115],[343.45,-40.39],[341.32,-43.856]],southeast,westSteps,...aisles,
      [[140.2,-49.7],[140.2,-54.699],[150.25,-54.699]],[[122.7,-76.5],[128.4,-76.5]],[[162.55,-19.4],[162.55,-48.6]],
      [[566,-333],[566,-337],...geo.boardwalk.slice(1),[614,-355]],
      [[546,-378],[546,-330]],[[-156.86,-356.8],[-156.65,-354.2],[-161.86,-354.2]],[[-74.48,-178],[-74.48,-182.5]],
      [[-135.513,-283.5],[-135.513,-289.86]],[[590,-117.17],[613,-117.17]],
      [[368,-72],[368,-78]],[[359.89,-13.56],[363.52,-7.64]],
      ...[-155.54,-156.86].map(x=>[[x,-371],[x,-367],[x,-355]])];
    for(const line of corridors){
      let last;
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i],n=Math.ceil(hypot(u-x,v-z)/1.25);
        for(let j=i===1?0:1;j<=n;j++){
          const a=make(mix(x,u,j/n),mix(z,v,j/n));
          if(blocked(a.x,a.z)){last=null;continue}
          a.extra=true;a.cost=1;custom.push(a);connect(a,last);last=a;
          for(const b of near(a,2.94))connect(a,b);
        }
      }
    }
    $('onRoute').onclick=()=>stop('已停止自动步行');
  }
  function around(start,r=4){
    const out=near(start,r);
    for(const a of custom)if(dist(start,a)<r&&clear(start,a))out.push(a);
    return out;
  }
  function plan(x,z){
    if(pathsChanged)init();
    if(!Number.isFinite(x+z)||blocked(x,z)||blocked(hero.x,hero.z))return null;
    const start=make(hero.x,hero.z),end=make(x,z);
    start.endpoint=end.endpoint=true;
    // Prefer the steps when crossing from the equipment-room forecourt to
    // the upper concrete approach. A parked car can still force a detour.
    const hut=p=>p.x>346&&p.x<351&&p.z>-45&&p.z<-37;
    const upper=p=>p.x>352&&p.x<357&&p.z>-25&&p.z<-19;
    if(hut(start)&&upper(end)||upper(start)&&hut(end)){
      const steps=[39.44,37.95,34.32,25.2].map(v=>make(364.335-.52268723*v,-6.315-.85252452*v));
      const line=[start,...(hut(start)?steps:steps.reverse()),end];
      if(line.slice(1).every((q,i)=>clear(line[i],q)))return line.slice(1);
    }
    if(dist(start,end)<20&&clear(start,end,.065))return [end];
    const first=around(start),close=new Set(around(end));
    if(!first.length||!close.size)return null;
    const dirty=new Set([start,end]);let tries=0;
    const graph={
      cleanDirty(){},
      markDirty(a){dirty.add(a)},
      neighbors(a){
        if(a===start)return first;
        if(++tries>50000)return [];
        const result=links.has(a)?links.get(a).slice():[];
        if(close.has(a))result.push(end);
        if(!a.extra){
          if(!a.next){
            a.next=[];
            for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
              if(!(i||j))continue;
              const b=cell(a.x+gap*i,a.z+gap*j);
              if(b&&clear(a,b))a.next.push(b);
            }
          }
          result.push(...a.next);
        }
        return result;
      }
    };
    let path;
    try{path=astar.search(graph,start,end,{heuristic:(a,b)=>1.36*dist(a,b)})}
    finally{dirty.forEach(a=>astar.cleanNode(a))}
    if(!path.length)return null;
    const out=[];let from=start;
    for(let i=0;i<path.length;){
      let j=min(path.length-1,i+11);
      while(j>i&&(!clear(from,path[j],.052)||path[i].cost===1&&path[j].cost===1&&
          dist(from,path[j])>8&&!onPath((from.x+path[j].x)*.5,(from.z+path[j].z)*.5)))j--;
      if(!clear(from,path[j]))return null;
      from=path[j];out.push({x:from.x,z:from.z});i=j+1;
    }
    return out;
  }
  function stop(msg){
    if(!active)return;
    active=null;motion.velocity.set(0,0,0);walkSpeed=headBob=0;
    $('onRoute').hidden=true;prevMap=-1;
    if(msg)toast(msg);
  }
  function start(x,z,name){
    if(Garage.guard())return false;
    if(hero.alt||motion.lift||motion.vy){toast('请先落地，再开始自动步行');return false}
    const points=plan(x,z);
    if(!points){toast('没有找到安全步道，请换一个路口或在附近落脚');return false}
    stop();closePanel();stopRide();if(cameraOpen)setCamera(false);leavePreview();syncMotion();
    hero.tilt=clamp(hero.tilt,-.13,.12);hero.fov=63;
    if(quietView)toggleQuiet();
    active={points,name,speed:0,left:points.reduce((v,b,i)=>v+dist(i?points[i-1]:hero,b),0),index:0};
    $('onRoute').hidden=false;$('fieldTip').hidden=true;$('toast').hidden=true;prevMap=-1;
    updateLabel();return true;
  }
  function updateLabel(){
    const label=active.name+' · '+Math.ceil(max(0,active.left))+' m';
    if($('routeInfo').textContent!==label)$('routeInfo').textContent=label;
  }
  // A walker at the end of a lane may have nowhere left to sidestep.
  // Find a short path around them. Check each leg against both static
  // geometry and the live crowd, including a safe return to the old path.
  function passWalker(a,fx,fz,d){
    const auto=Traffic7.contact(hero.x+.09*fx,hero.z+.09*fz,.75);
    if(d<1.85&&!auto)return;
    const offset=(along,side)=>({x:hero.x+fx*along-fz*side,z:hero.z+fz*along+fx*side});
    function available(u,v){
      if(!clear(u,v))return false;
      const n=Math.ceil(dist(u,v)/.052);
      for(let i=1;i<=n;i++){
        const x=mix(u.x,v.x,i/n),z=mix(u.z,v.z,i/n);
        if(residenceGate.blocks(x,z)||!Crowd.open(x,z))return false;
      }
      return true;
    }
    // Find a short, walkable path around a car or a queue. The local grid
    // is temporary. Every new edge still passes the actual static + live tests.
    if(auto){
      const tail=a.points.slice(a.index),goal=tail.at(-1);
      let targetIndex=0,end=offset(min(d,8.4),0);
      while(targetIndex<tail.length&&(dist(hero,end)<4||!Crowd.open(end.x,end.z))){
        const u=tail[targetIndex++],b=tail[targetIndex];
        if(!b){end=u;break}
        const t=min(1,6.5/(dist(u,b)||1));
        end={x:mix(u.x,b.x,t),z:mix(u.z,b.z,t)};
      }
      if(dist(hero,goal)<12){end=goal;targetIndex=tail.length}
      // When the endpoint is occupied, step back and to the side of the
      // vehicle before resuming. This also clears a head-on meeting.
      const C=cos(auto.h),S=sin(auto.h);
      const ax=(hero.x-auto.x)*C+(hero.z-auto.z)*S;
      const az=(hero.x-auto.x)*S-(hero.z-auto.z)*C;
      const side=ax<0?-1:1;
      if(!Crowd.open(end.x,end.z)||a.retry){
        // A queue can occupy the next three waypoints. If a tree
        // obstructs the usual route around a bumper, also try pulling
        // out beside the door or taking a few steps backwards.
        const around=Math.sign(az||1)*max(3.65,abs(az)+.32);
        for(const along of [around,az,az+1.16,az-1.16,az+2.28,az-2.28])
        for(const u of [side*2.8,-side*2.8,side*2.25,-side*2.25]){
          const [x,z]=Garage.at(auto,u,along);
          const p={x,z};
          if(dist(hero,p)<.42||!available(hero,p))continue;
          const next=a.points[a.index];
          const detour=[p];
          // When the pullout is at a wall corner, rejoin through our last
          // clear position. The same full-edge tests apply in both directions.
          if(!clear(p,next))detour.push({x:hero.x,z:hero.z});
          a.left+=detour.length===1?dist(hero,p)+dist(p,next)-d:2*dist(hero,p);
          a.points.splice(a.index,0,...detour);a.dwell=2.15;a.retry=false;
          return;
        }
      }
      a.retry=true;
      if(!Crowd.open(end.x,end.z))return;
      const todo=[{x:hero.x,z:hero.z,i:0,j:0,prev:null}],used=new Set([0]);
      for(let t=0;t<todo.length&&t<660;t++){
        const p=todo[t];
        if(t&&dist(p,end)<10.5&&available(p,end)){
          const line=[end];let k=p;
          while(k.prev){line.push({x:k.x,z:k.z});k=k.prev}
          line.reverse();
          let old=0,last=hero;
          for(let j=0;j<targetIndex;j++){old+=dist(last,tail[j]);last=tail[j]}
          if(!targetIndex)old=dist(hero,end);
          last=hero;
          for(const b of line){a.left+=dist(last,b);last=b}
          a.left-=old;a.retry=false;a.points.splice(a.index,targetIndex,...line);
          return;
        }
        for(const [du,dv] of [[1,0],[1,-1],[1,1],[0,1],[0,-1],[-1,1],[-1,-1],[-1,0]]){
          const i=p.i+du,j=p.j+dv,key=i*128+j;
          if(used.has(key)||abs(j)>13||i< -7||i>21)continue;
          const v=offset(i*.44,j*.44);
          if(!available(p,v))continue;
          used.add(key);todo.push({...v,i,j,prev:p});
        }
      }
      return;
    }
    for(const shift of [.7,-.7,1.12,-1.12,1.51,-1.51]){
      const u=offset(0,shift),v=offset(min(d*.7,1.91),shift),w=offset(min(d,2.94),0);
      if(!available(hero,u)||!available(u,v)||!available(v,w))continue;
      a.points.splice(a.index,0,u,v,w);
      a.left+=dist(hero,u)+dist(u,v)+dist(v,w)-dist(hero,w);
      return;
    }
  }
  function tick(dt){
    const a=active;
    if(a.sleep>0){a.sleep-=dt;motion.velocity.set(0,0,0);return}
    a.speed=T.MathUtils.damp(a.speed,min(fastMode===2?15.3:fastTravel()?10.2:5.1,max(.65,sqrt(14*a.left))),8,dt);
    let remain=dt*a.speed;
    while(remain>1e-7){
      const b=a.points[a.index],d=dist(hero,b);
      if(d<.00001){
        if(a.dwell){a.sleep=a.dwell;a.dwell=0}
        if(++a.index===a.points.length){stop('已到达 · '+a.name);return}
        if(a.sleep>0){motion.velocity.set(0,0,0);return}
        continue;
      }
      const ds=min(remain,d,.064),fx=(b.x-hero.x)/d,fz=(b.z-hero.z)/d;
      const x=hero.x+ds*fx,z=hero.z+ds*fz;
      if(residenceGate.blocks(x,z))return;
      if(!Crowd.open(x,z)){
        motion.velocity.set(0,0,0);a.wait=(a.wait||0)+dt;
        if(a.wait>.4){passWalker(a,fx,fz,d);a.wait=0}
        return;
      }
      a.wait=0;
      if(!stepAllowed(x,z)){
        const goal=a.points.at(-1),path=(a.replans||0)<3&&plan(goal.x,goal.z);
        if(path?.length){
          a.replans=(a.replans||0)+1;a.points=path;a.index=0;a.retry=false;a.dwell=0;
          a.left=path.reduce((v,b,i)=>v+dist(i?path[i-1]:hero,b),0);return;
        }
        stop('前方步道受阻，已停下');return
      }
      hero.x=x;hero.z=z;motion.velocity.set(fx*a.speed,0,fz*a.speed);
      const angle=Math.atan2(fx,-fz)-hero.yaw;
      if(!drag&&performance.now()>motion.lookUntil)hero.yaw+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-ds*2.15));
      const before=floor(step/TAU);
      step+=ds*TAU/(fastTravel()?1.18:.94);
      if(floor(step/TAU)>before)noiseBurst(0,.10,410,.067);
      a.left-=ds;remain-=ds;
    }
    walkSpeed=a.speed;headBob=clamp(walkSpeed/3);
    hero.eye=T.MathUtils.damp(hero.eye,1.72,9,dt);updateLabel();
  }
  function paint(ctx,X,Y){
    if(!active)return;
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();ctx.moveTo(X(hero.x),Y(hero.z));
    for(const q of active.points.slice(active.index))ctx.lineTo(X(q.x),Y(q.z));
    ctx.lineWidth=7;ctx.strokeStyle='#fff7df';ctx.stroke();ctx.lineWidth=4;ctx.strokeStyle='#db572a';ctx.stroke();
    const goal=active.points.at(-1);
    ctx.beginPath();ctx.arc(X(goal.x),Y(goal.z),6,0,TAU);ctx.fillStyle='#e75027';ctx.fill();ctx.restore();
  }
  return {start,stop,tick,init,invalidate,paint,plan,get active(){return active}};
})();

;

'use strict';
// The playable student and passers-by share the same mesh factory and joint lengths.
const Student=(()=>{
  let rig,group,body,cycle,fork,crank,shadow;
  let wheels=[],shoes=[],pedals=[],pack,roll=0,pedal=0,face=0;
  const blue=0x1789df,navy=0x253c59,dark=0x202931,white=0xfff6dd;
  function init(parts){
    rig=parts;
    const {root,ao,part,oval,legs,arms}=rig;
    group=new T.Group();body=new T.Group();cycle=new T.Group();
    group.name='石牌拾光 · 漫游学生';group.visible=false;
    scene.add(group); group.add(body,cycle,ao); body.add(root);
    shadow=ao;ao.position.y=.095;
    const box=(color,x,y,z,w,h,d,p=root)=>part(geos.box,color,x,y,z,w,h,d,p);
    const rod=(parent,c,a,b,r)=>{
      const A=new V(...a),B=new V(...b),m=A.clone().lerp(B,.5);
      const o=part(geos.cyl,c,m.x,m.y,m.z,r*2,A.distanceTo(B),r*2,parent);
      o.quaternion.setFromUnitVectors(up,B.sub(A).normalize());return o;
    };
    // Cream campus jacket, navy ribbing, leather daypack and an enamel badge.
    part(geos.cyl,navy,0,1.428,0,.191,.04,.164);
    part(geos.cyl,navy,0,.947,0,.342,.05,.245);
    oval(0x292023,0,1.688,-.012,.231,.152,.244);
    for(const s of sides){
      oval(0x251e20,s*.072,1.651,.088,.093,.084,.071);
      oval(0x302024,s*.041,1.587,.107,.014,.023,.012);
      oval(0xda9671,s*.093,1.566,0,.041,.071,.038);
      oval(0x30262a,s*.095,1.621,-.002,.041,.09,.137);
      oval(0x392a25,s*.102,1.635,.029,.025,.089,.072);
      oval(navy,s*.143,1.318,.087,.041,.304,.059).rotation.x=-.24;
      rod(root,navy,[s*.142,1.415,.103],[s*.138,1.429,-.123],.02);
    }
    pack=new T.Group();root.add(pack);pack.position.set(0,1.195,-.186);
    const pine=0x215755,strap=0xb47441;
    box(pine,0,0,0,.32,.355,.157,pack);
    oval(pine,0,.15,0,.32,.126,.157,pack);
    box(0x184241,0,-.079,-.091,.275,.14,.07,pack);
    box(0x487975,0,.109,-.084,.318,.112,.041,pack);
    box(strap,0,-.028,-.132,.26,.014,.011,pack);
    box(white,0,.102,-.106,.084,.052,.012,pack);
    box(0xc04f38,0,.102,-.114,.056,.028,.01,pack);
    for(const s of sides){
      box(strap,s*.105,.08,-.113,.027,.152,.017,pack);
      box(0xe5c083,s*.105,.024,-.123,.032,.025,.009,pack);
      oval(pine,s*.156,-.009,0,.051,.351,.15,pack);
    }
    part(geos.cyl,0xb2d8d1,-.18,-.049,0,.062,.174,.062,pack);
    part(geos.cyl,navy,-.18,.047,0,.048,.031,.048,pack);
    for(let i=0;i<2;i++){
      const calf=legs[i][1],shoe=calf.children[1];shoes.push(shoe);
      shoe.scale.set(.142,.123,.263);
      box(navy,0,-.194,0,.027,.038,.106,arms[i]);
    }
    // A complete rotating city bicycle in the follow view, +Z along the road.
    fork=new T.Group();fork.position.set(0,0,.49);cycle.add(fork);
    crank=new T.Group();crank.position.set(0,.34,.02);cycle.add(crank);
    const tyre=new T.TorusGeometry(.308,.029,7,36);
    for(const s of sides){
      const front=s===1,p=front?fork:cycle,z=front?.096:-.565;
      const wheel=new T.Group();p.add(wheel);wheel.position.set(0,.342,z);wheels.push(wheel);
      part(tyre,dark,0,0,0,1,1,1,wheel).rotation.y=PI/2;
      part(new T.TorusGeometry(.278,.011,5,30),0xb3c4cf,0,0,0,1,1,1,wheel).rotation.y=PI/2;
      for(let k=0;k<9;k++){
        const y=.277*sin(k*PI/9),v=.277*cos(k*PI/9);
        rod(wheel,0xb0bec8,[0,y,v],[0,-y,-v],.0035);
      }
      rod(wheel,blue,[-.065,0,0],[.065,0,0],.049);
      rod(cycle,blue,[s*.05,.34,-.565],[s*.05,.34,.02],.022);
      rod(cycle,blue,[s*.05,.34,-.565],[0,.844,-.17],.019);
      rod(fork,blue,[s*.055,.34,.096],[s*.02,.791,0],.022);
      const pedal=box(dark,s*.119,0,0,.133,.034,.087,crank);pedal.position.y=s*.155;pedals.push(pedal);
      rod(crank,dark,[s*.071,0,0],[s*.09,s*.155,0],.014);
      rod(fork,dark,[s*.19,1.085,-.02],[s*.314,1.094,-.155],.023);
      box(0xff8560,s*.052,.503,-.841,.027,.048,.021,cycle);
    }
    rod(cycle,blue,[0,.34,.02],[0,.865,.482],.04);
    rod(cycle,blue,[0,.34,.02],[0,.877,-.18],.036);
    rod(cycle,blue,[0,.714,-.12],[0,.83,.481],.028);
    rod(cycle,0xa5b3ba,[0,.78,-.166],[0,.94,-.199],.021);
    oval(dark,0,.927,-.186,.252,.104,.31,cycle);
    rod(fork,blue,[0,.565,.026],[0,1.08,-.012],.032);
    rod(fork,dark,[-.207,1.085,-.02],[.207,1.085,-.02],.019);
    box(blue,0,.802,.19,.38,.022,.235,fork);
    for(const s of sides){
      box(blue,s*.191,.896,.19,.017,.196,.259,fork).rotation.z=-s*.107;
      box(blue,0,.896,.19+s*.124,.399,.196,.017,fork).rotation.x=s*.107;
    }
    Wardrobe.init(rig,root.children.filter(o=>!arms.includes(o)&&!legs.some(pair=>o===pair[0])),pack);
    group.traverse(n=>n.layers.set(3));camera.layers.enable(3);
  }
  // Solve the two segments against the rotating handlebar, in shoulder space.
  // No skinned-mesh dependency: the campus walker already has separate elbow nodes.
  const downArm=new V(0,-1,0),grip=new V(),bias=new V(),joint=new V(),wrist=new V();
  const upperQ=new T.Quaternion(),lowerQ=new T.Quaternion();
  function reachGrip(arm,s,mount){
    arm.scale.setScalar(1);
    if(mount<.7)return;
    const blend=T.MathUtils.smoothstep(mount,.7,.99),elbow=arm.children[0];
    const hand=elbow.children[1].position;
    grip.set(s*.246,1.088,-.074);
    fork.localToWorld(grip);
    rig.root.worldToLocal(grip).sub(arm.position);
    const d=grip.length(),a=-elbow.position.y,b=hand.length();
    const scale=clamp(d/(a+b-.003),1,1.16);
    const span=clamp(d/scale,abs(a-b)+.001,a+b-.001);
    const along=(a*a-b*b+span*span)/(2*span);
    grip.normalize();
    bias.set(.46*s,-1,-.3);bias.addScaledVector(grip,-bias.dot(grip)).normalize();
    joint.copy(grip).multiplyScalar(along).addScaledVector(bias,sqrt(max(0,a*a-along*along)));
    wrist.copy(grip).multiplyScalar(span).sub(joint);
    upperQ.setFromUnitVectors(downArm,joint.normalize());
    arm.quaternion.slerp(upperQ,blend);
    wrist.applyQuaternion(upperQ.invert()).normalize();
    lowerQ.setFromUnitVectors(bias.copy(hand).normalize(),wrist);
    elbow.quaternion.slerp(lowerQ,blend);
    arm.scale.setScalar(mix(1,scale,blend));
  }
  function update(dt,show,base,mount,walk=null){
    const riding=!walk&&ride.active,speed=walk?walk.speed:walkSpeed,feet=walk?walk.lift:motion.lift,walker=walk||hero;
    if(!group)return;
    group.visible=show;
    if(!show)return;
    const v=walk?walk.velocity:motion.velocity,pace=clamp(speed/2.3),run=clamp((speed-2.3)/2.8);
    const heading=riding?ride.heading:v.lengthSq()>.008?Math.atan2(v.x,-v.z):face;
    if(!dt||(!walk&&WalkCam.snap)||walk?.snap)face=riding?ride.heading:walker.yaw;
    face+=Math.atan2(sin(heading-face),cos(heading-face))*(1-Math.exp(-dt*(riding?20:13)));
    const scale=Wardrobe.size;
    group.scale.setScalar(scale);
    const floorY=walk?base:campusFloor(hero.x,hero.z);
    const wheelsY=mount>.01?wheelSupport(hero.x,hero.z,face,scale,ride.steer):null;
    group.rotation.order='YXZ';group.rotation.y=PI-face;
    // Fade the bicycle and rider together without shrinking the support angle.
    group.rotation.x=wheelsY?wheelsY.pitch:0;
    group.position.set(walker.x,wheelsY?wheelsY.y:floorY+.009*scale,walker.z);
    shadow.scale.set(1.08,1.37+mount*.81,1);
    const gait=pace*(1-mount)*(feet>.02?.22:1);
    const sway=sin((walk?walk.step:step)*.5/Math.sqrt(scale));
    const tiny=Wardrobe.index===1?1-mount:0;
    body.position.set(0,feet/scale-.351*tiny+.093*mount-.026*gait*abs(sway)+.003*cos(playingTime*2.6),-.178*mount);
    body.rotation.z=.023*gait*sway+mount*.08*ride.steer;
    const pitch=.34*mount+.15*run+.044*gait;
    rig.root.rotation.x=pitch;
    rig.root.position.set(0,.913*(1-cos(pitch)),-.913*sin(pitch));
    pack.rotation.z=.024*gait*sway;
    cycle.visible=mount>.01;cycle.position.y=0;
    cycle.scale.set(1,1,1);cycle.rotation.z=ride.steer*mount*.048;
    shadow.position.y=.012;
    // Keep the tyres planted while the rider changes pose. Fade the whole bicycle together.
    if(!cycle.userData.paint){
      const clones=new Map();
      cycle.traverse(o=>{if(o.isMesh){if(!clones.has(o.material))clones.set(o.material,o.material.clone());o.material=clones.get(o.material)}});
      cycle.userData.paint=[...clones.values()];
    }
    for(const m of cycle.userData.paint){
      const a=T.MathUtils.smoothstep(mount,.01,.65);
      if(m.transparent!==(a<1)){m.transparent=a<1;m.needsUpdate=true}
      m.opacity=a;
    }
    fork.rotation.y=-ride.steer*.25;
    roll+=ride.speed*dt/(scale*.337);
    if(motion.pedaling)pedal+=ride.speed*dt*1.32;
    for(const wheel of wheels)wheel.rotation.x=roll;
    crank.rotation.x=pedal;
    for(let i=0;i<2;i++){
      const s=sides[i],a=(walk?walk.step:step)*.5/Math.sqrt(scale)+PI*i,[thigh,calf]=rig.legs[i],arm=rig.arms[i];
      thigh.scale.y=1-.39*tiny;
      const airborne=clamp(feet*5);
      const knee=.056+gait*(.22+(.64+.47*run)*max(0,cos(a)))+airborne*(i?.75:.45);
      let hip=-(.52+.23*run)*gait*sin(a)-knee*.43;
      const py=.34+s*.155*cos(pedal)+.078,pz=.02+s*.155*sin(pedal)+.178;
      const down=1.006-py,d=clamp(hypot(down,pz),.021,.8399);
      const bend=Math.acos(clamp((d*d-.429**2-.411**2)/(2*.429*.411),-1,1));
      hip=mix(hip,-Math.atan2(pz,down)-Math.atan2(.411*sin(bend),.429+.411*cos(bend)),mount);
      thigh.rotation.x=hip-pitch;calf.rotation.x=mix(knee,bend,mount);
      shoes[i].rotation.x=-(hip+calf.rotation.x)*.82;
      // Hands meet the swept-back grips while pedalling. At speed the forearms
      // stay bent; slow walking has a small counter-swing against the leading knee.
      arm.rotation.set(0,0,0);arm.children[0].rotation.set(0,0,0);
      arm.rotation.x=mix(.055+(.39+.37*run)*gait*sin(a)+.33*run-.18*airborne,-.605-ride.steer*s*.21,mount);
      arm.children[0].rotation.x=mix(-.24-.87*run,-.555+ride.steer*s*.23,mount);
      arm.rotation.z=s*(.087+.064*mount+.23*airborne+.035*gait);
      reachGrip(arm,s,mount);
      if(tiny&&mount<.7)arm.scale.set(1+.23*tiny,1-.28*tiny,1+.23*tiny);
      pedals[i].rotation.x=-pedal;
    }
    Wardrobe.sync(mount);
  }
  return {init,update,get model(){return group},hide(){if(group)group.visible=false}};
})();

;

'use strict';
// Ground motion stays in campus coordinates. The orbiting camera has its own spring.
const motion={velocity:new V(),turn:0,shift:0,lift:0,vy:0,lookUntil:0,pedaling:false};
const WalkCam={
  follow:true, distance:0, radius:3.65, mount:0, snap:true,
  yaw:0,pitch:0,axis:new V(),spring:new V(), mountV:{value:0},distanceV:{value:0},
  yawV:{value:0},pitchV:{value:0},fovV:{value:0},field:63,
  hide(){Student.hide();this.snap=true},
  toggle(){
    if(Garage.guard()||hero.alt||cameraOpen)return;
    if(fieldFocus){leavePreview();this.follow=true}else this.follow=!this.follow;
    $('viewLabel').textContent=this.follow?'跟随':'第一人称';
    $('viewBtn').setAttribute('aria-pressed',String(this.follow));
    toast(this.follow?'第三人称 · 滚轮调整距离':'第一人称 · 拖动或点击画面环视');
  }
};
function leavePreview(){
  if(!fieldFocus)return;
  fieldFocus=null;hero.fov=63;
  if(!hero.alt)hero.tilt=clamp(hero.tilt,-.13,.17);
}
// Keep a short in-memory trail of actually walked positions. Never backtrack across a teleport.
const trail17=[];
function recordStep17(){
  if(motion.lift||motion.vy||ride.active||Garage.active||hero.alt)return;
  const {x,z}=hero,last=trail17.at(-1);
  if(last){
    const d=hypot(last.x-x,last.z-z);
    if(d<.51)return;
    if(d>3.1)trail17.length=0;
  }
  if(!blocked(x,z,.045)&&!residenceGate.blocks(x,z)){
    trail17.push({x,z});if(trail17.length>16)trail17.shift();
  }
}
function backtrack17(){
  if(!started||watching||hero.alt||ride.active||Garage.active||cameraOpen)return;
  const {x,z}=hero;
  let best,score=Infinity;
  for(const q of trail17){
    const d=hypot(x-q.x,z-q.z),delta=abs(d-3);
    if(d<.62||d>6||delta>=score||blocked(q.x,q.z,.04)||residenceGate.blocks(q.x,q.z)||!Crowd.open(q.x,q.z))continue;
    best=q;score=delta;
  }
  if(!best){toast('暂无可退回的脚印，可打开地图选择落脚点');return}
  CampusNav.stop();leavePreview();releaseMotion();resetMovement();groundView=null;
  Object.assign(hero,best);drawPlayer();toast('已退回刚才走过的位置');
}
function resetMovement(){
  trail17.length=0;
  flightReset();
  motion.velocity.set(0,0,0);motion.turn=motion.shift=motion.lift=motion.vy=0;
  motion.pedaling=false;motion.lookUntil=0;
  WalkCam.snap=true;
}
function ceilingAt(x,z){
  if(x>475.6&&x<487&&z>-102.6&&z<-97.45)return 3.94;
  if(x< -154&&x> -162.66&&z> -364&&z< -352.7)return x< -158.4?4:3.52;
  return mathRoof4(x,z);
}
function jump(){
  if(Garage.active)return;
  if(started&&!watching&&!activePage&&!hero.alt&&!ride.active&&!cameraOpen&&motion.lift===0&&motion.vy===0)
    {CampusNav.stop();leavePreview();motion.vy=4.82;}
}
// Slide along a stopped street car like a wall, using its own heading.
// Stop on key-up and keep both the static and moving collision checks.
function slidePastCar(x,z,dx,dz){
  const c=Traffic7.contact(x+dx,z+dz,.58);
  if(!c||c.v>1.4)return false;
  const S=sin(c.h),C=cos(c.h),u=(x-c.x)*C+(z-c.z)*S,v=(x-c.x)*S-(z-c.z)*C;
  const length=hypot(dx,dz),a=dx*C+dz*S,b=dx*S-dz*C;
  // Prefer the nearest edge without reversing the player's direction.
  const nose=abs(v)>2.31&&abs(u)<1.55;
  const du=nose?Math.sign(u||a||1):0;
  const dv=nose?0:Math.sign(abs(b)>.24*length?b:v||1);
  if(du*a+dv*b<-.6*length)return false;
  const nx=x+length*(du*C+dv*S),nz=z+length*(du*S-dv*C);
  if(!stepAllowed(nx,nz)||!Crowd.open(nx,nz))return false;
  hero.x=nx;hero.z=nz;return true;
}
function slideParked17(dx,dz){
  if(!dx&&!dz)return false;
  const {x,z}=hero,bin=collisionCells.get(floor((x+dx)/8)*2048+floor((z+dz)/8));
  if(!bin)return false;
  for(const e of bin){
    const c=e.parked;if(!c||Garage.distance2(c.x,c.z,c.h,x+dx,z+dz)>.273**2)continue;
    const C=cos(c.h),S=sin(c.h),u=(x-c.x)*C+(z-c.z)*S,v=(x-c.x)*S-(z-c.z)*C;
    const a=u-clamp(u,-.97,.97),b=v-clamp(v,-2.32,2.32);
    const den=hypot(a,b);if(den<.0001)continue;
    const nx=(C*a+S*b)/den,nz=(S*a-C*b)/den,d=dx*nx+dz*nz;
    if(d>=0)continue;
    const X=x+dx-d*nx,Z=z+dz-d*nz;
    if(hypot(X-x,Z-z)<.00001||!stepAllowed(X,Z)||!Crowd.open(X,Z))continue;
    hero.x=X;hero.z=Z;
    const vel=motion.velocity,dot=vel.x*nx+vel.z*nz;
    if(dot<0){vel.x-=nx*dot;vel.z-=nz*dot}
    return true;
  }
  return false;
}
function advanceGround(dt,forward,across){
  recordStep17();
  const v=motion.velocity,norm=max(1,hypot(across,forward)),run=fastTravel();
  const speed=fastMode===2?15.3:run?cruise.run:cruise.walk;
  const tx=(sin(hero.yaw)*forward+cos(hero.yaw)*across)*speed/norm;
  const tz=(-cos(hero.yaw)*forward+sin(hero.yaw)*across)*speed/norm;
  const braking=!(forward||across);
  // Integrate planar velocity instead of snapping the heading of the current speed.
  const accel=fastMode===2?(braking?88:43):braking?58:v.x*tx+v.z*tz<0?44:run?32:21;
  const startX=hero.x,startZ=hero.z;
  for(let remain=dt;remain>1e-8;remain-=1/180){
    const h=min(1/180,remain),floorBefore=elevation();
    const x=tx-v.x,z=tz-v.z,d=hypot(x,z),t=min(h,d/accel);
    const dx=v.x*h+x*(h-.5*t)*(d?min(1,h*accel/d):0);
    const dz=v.z*h+z*(h-.5*t)*(d?min(1,h*accel/d):0);
    if(d){const k=min(1,h*accel/d);v.x+=x*k;v.z+=z*k}
    if(abs(hero.x+156.2)<1.49&&abs(hero.z+359.45)<2.16&&abs(dz)>1.8*abs(dx)){
      const lane=hero.x< -156.2?-156.86:-155.54;
      if(abs(hero.x-lane)<.53){
        const u=T.MathUtils.damp(hero.x,lane,13,h);
        if(stepAllowed(u,hero.z)&&Crowd.open(u,hero.z))hero.x=u;
      }
    }
    if(!(forward||across)||!slidePastCar(hero.x,hero.z,dx,dz)){
    // Preserve diagonal steps through narrow gaps before trying either axis.
    if((dx||dz)&&stepAllowed(hero.x+dx,hero.z+dz)&&Crowd.open(hero.x+dx,hero.z+dz)){
      hero.x+=dx;hero.z+=dz;
    }else if(!slideParked17(dx,dz)){
    if(abs(dx)>1e-9){
      if(stepAllowed(hero.x+dx,hero.z)&&Crowd.open(hero.x+dx,hero.z))hero.x+=dx;else v.x=0;
    }
    if(abs(dz)>1e-9){
      if(stepAllowed(hero.x,hero.z+dz)&&Crowd.open(hero.x,hero.z+dz))hero.z+=dz;else v.z=0;
    }
    }
    }
    // Preserve world-space foot position across tread edges, then integrate gravity.
    const drop=floorBefore-elevation();
    if(motion.vy||motion.lift||drop>.22){
      motion.lift+=drop+motion.vy*h-7.9*h*h;motion.vy-=15.8*h;
      const room=max(0,ceilingAt(hero.x,hero.z)-elevation()-.071-2.01*Wardrobe.size);
      if(motion.lift>room){motion.lift=room;motion.vy=min(0,motion.vy)}
      if(motion.lift<=0){motion.lift=motion.vy=0}
    }
  }
  walkSpeed=v.length();
  const travel=hypot(hero.x-startX,hero.z-startZ);
  const old=floor(step/TAU);
  if(motion.lift===0)step+=travel*TAU/mix(.80,1.23,clamp((walkSpeed-2.3)/2.8));
  if(floor(step/TAU)>old)noiseBurst(0,.105,run?510:400,.074);
  headBob=T.MathUtils.damp(headBob,clamp(walkSpeed/2.3),14,dt);
}
function move(dt){
  residenceGate.tick(dt);Traffic7.tick(dt);Crowd.tick(dt);
  const k=code=>Number(keys.has(code));
  const forward=Touch18.throttle()??clamp(Number(!!(k('KeyW')||k('ArrowUp')))-Number(!!(k('KeyS')||k('ArrowDown')))-joyY,-1,1);
  const across=clamp(k('KeyD')-k('KeyA')+joyX,-1,1);
  const turn=k('ArrowRight')-k('ArrowLeft');
  if(Garage.active)return Garage.tick(dt,forward,clamp(across+turn,-1,1));
  if(CampusNav.active){
    if(forward||across||turn||ride.active||hero.alt||cameraOpen)CampusNav.stop('已接管移动');
    else return CampusNav.tick(dt);
  }
  if((forward||across)&&fieldFocus&&!cameraOpen)leavePreview();
  hero.tilt=clamp(hero.tilt+dt*(k('KeyR')-k('KeyZ')),-1.48,1.4);
  motion.pedaling=ride.active&&forward>0;
  if(ride.active){
    if(cameraOpen)hero.yaw+=turn*dt*1.86;
    else stepRide(dt,forward,clamp(across+turn,-1,1));
    hero.eye=T.MathUtils.damp(hero.eye,1.56,9,dt);
    return;
  }
  motion.turn=T.MathUtils.damp(motion.turn,turn*1.93,18,dt);
  hero.yaw+=motion.turn*dt;
  if(forward||across){
    if(!cameraOpen&&hero.fov<55)hero.fov=T.MathUtils.damp(hero.fov,63,6,dt);
    hero.eye=T.MathUtils.damp(hero.eye,1.72,9,dt);
  }
  if(hero.alt){
    flightControl(dt,forward,across,turn);
  }else advanceGround(dt,forward,across);
}

// Only index occupied cells. Camera sweep ignores open water and respects walls and trunks.
const cameraCells=new Map();
function indexCameraWalls(){
  for(const entry of [...wallIndex,...fenceIndex,...solids]){
    const [x,z,u,v]=entry;
    for(let a=floor((x-.28)/8);a<=floor((u+.28)/8);a++)
      for(let b=floor((z-.28)/8);b<=floor((v+.28)/8);b++){
        const key=a*2048+b;if(!cameraCells.has(key))cameraCells.set(key,[]);
        cameraCells.get(key).push(entry);
      }
  }
}
function cameraObstacle(x,z){
  if(Traffic7.contact(x,z,.24))return true;
  const group=cameraCells.get(floor(x/8)*2048+floor(z/8));
  return group?.some(([l,t,r,b,poly])=>x>=l-.20&&x<=r+.20&&z>=t-.20&&z<=b+.20&&
    (!poly||inside(x,z,poly)||inside(x-.18,z-.18,poly)||inside(x+.18,z-.18,poly)||
    inside(x-.18,z+.18,poly)||inside(x+.18,z+.18,poly)));
}
function drawPlayer(dt=0){
  if(Garage.active)return Garage.draw(dt);
  if(!dt&&!hero.alt)Crowd.arrive();
  const c=WalkCam,air=!!hero.alt,first=cameraOpen||air||!!fieldFocus;
  const following=c.follow&&!first;
  if($('viewBtn').getAttribute('aria-pressed')!==String(following)){
    $('viewBtn').setAttribute('aria-pressed',String(following));
    $('viewLabel').textContent=following?'跟随':'第一人称';
  }
  const spring=(val,to,ref,time)=>!dt||c.snap?(ref.value=0,to):
    CampusControls.smoothDamp(val,to,ref,time,Infinity,dt);
  c.mount=spring(c.mount,+ride.active,c.mountV,.13);
  const level=elevation();
  groundView=c.snap||groundView===null||air?level:T.MathUtils.damp(groundView,level,19,dt);
  const bob=air||ride.active||cameraOpen?0:sin(step)*headBob*.013;
  const sizeFactor=Wardrobe.size;
  const eye=(air||fieldFocus||cameraOpen?hero.eye:hero.eye*sizeFactor)+hero.alt+groundView+motion.lift+bob;
  // Widen the lens gradually for running and higher cycling speeds.
  const speedBoost=air?min(8,flightState.speed*.12):ride.active?ride.speed*.47:min(6,max(0,walkSpeed-2.3)*1.16);
  c.field=spring(c.field,hero.fov+(first&&(!air||cameraOpen)?0:speedBoost),c.fovV,.23);
  const yaw=c.yaw+Math.atan2(sin(hero.yaw-c.yaw),cos(hero.yaw-c.yaw));
  const pitch=following?clamp(hero.tilt-.155,-1.07,.35):hero.tilt;
  c.yaw=spring(c.yaw,yaw,c.yawV,following?.072:.027);
  c.pitch=spring(c.pitch,pitch,c.pitchV,following?.089:.038);
  const dir=new V(sin(c.yaw)*cos(c.pitch),sin(c.pitch),-cos(c.yaw)*cos(c.pitch));
  const desired=new V(hero.x,eye,hero.z);
  if(following)desired.y=groundView+1.27*sizeFactor+motion.lift*.70+.04*c.mount;
  if(c.snap||!dt||first){c.axis.copy(desired);c.spring.set(0,0,0)}
  else CampusControls.smoothDampVec3(c.axis.clone(),desired,c.spring,following?.075:.034,Infinity,dt,c.axis);
  let reach=following?(c.radius+.72*c.mount)*sqrt(sizeFactor):0;
  if(reach){
    for(let s=.20;s<=reach+.11;s+=.11){
      const x=c.axis.x-dir.x*s,z=c.axis.z-dir.z*s;
      if(c.axis.y-dir.y*s>ceilingAt(x,z)-.17||cameraObstacle(x,z)||Crowd.lens(x,c.axis.y-dir.y*s,z)||c.axis.y-dir.y*s<groundHeight(x,z)+.38){
        reach=max(0,s-.25);break;
      }
    }
  }
  c.distance=first?0:spring(c.distance,reach,c.distanceV,reach<c.distance?.084:.152);
  if(c.distance>reach&&following){c.distance=reach;c.distanceV.value=0}
  if(first)c.distanceV.value=0;
  const cameraPt=c.axis.clone().addScaledVector(dir,-c.distance);
  if(following&&c.distance<1.4){
    const close=clamp((1.4-c.distance)/.65);
    cameraPt.y=mix(cameraPt.y,eye,close);
    dir.y=mix(dir.y,sin(hero.tilt),close);dir.normalize();
  }
  if(!air)cameraPt.y=min(cameraPt.y,ceilingAt(cameraPt.x,cameraPt.z)-.18);
  pose([...cameraPt.toArray(),...cameraPt.clone().add(dir).toArray(),fits(c.field)]);
  if(air&&!cameraOpen)camera.rotateZ(flightState.bank);
  Student.update(dt,c.distance>.85&&!first,level,c.mount);
  c.snap=false;
  updateRideView(dt);drawWorld(playingTime);hud();
}
let lookControls;
function lookBy(dx,dy){
  if(Avenue7.active)return Avenue7.look(dx,dy);
  if(!started||activePage||watching)return;
  if(Garage.active)return Garage.rotate(dx,dy);
  if(CampusNav.active)motion.lookUntil=performance.now()+1200;
  if(ride.active&&!cameraOpen){
    ride.look=clamp(ride.look+dx,-1.48,1.48);motion.lookUntil=performance.now()+720;
    hero.yaw=ride.heading+ride.look;
  }else hero.yaw+=dx;
  hero.tilt=clamp(hero.tilt+dy,-1.48,1.40);
}
function setupMouse(){
  const eye=new T.Object3D();eye.rotation.order='YXZ';
  lookControls=new CampusControls.PointerLockControls(eye,canvas);
  lookControls.pointerSpeed=1.15;
  lookControls.addEventListener('change',()=>{
    lookBy(-eye.rotation.y,eye.rotation.x);
    eye.rotation.set(0,0,0);
  });
  lookControls.addEventListener('unlock',()=>{releaseMotion();$('play').classList.remove('looking')});
  lookControls.addEventListener('lock',()=>{$('play').classList.add('looking')});
  canvas.addEventListener('click',e=>{
    if(Avenue7.active||!started||watching||activePage||e.pointerType==='touch'||!canvas.requestPointerLock||
       document.pointerLockElement||e.button!==0||motion.shift>4||matchMedia('(pointer:coarse)').matches)return;
    const request=canvas.requestPointerLock();
    request?.catch(()=>toast('可按住鼠标拖动视角'));
  });
}
let hintTimer;
function showHints(){
  const field=$('fieldTip');
  field.hidden=false;
  field.textContent=matchMedia('(pointer:coarse)').matches?'左侧摇杆移动　·　拖动画面转头':'WASD 移动　·　空格跳跃　·　J 角色　·　M 地图　·　Y 骑车　·　F 上汽车';
  clearTimeout(hintTimer);hintTimer=setTimeout(()=>field.hidden=true,5400);
}

;

'use strict';
const cruise={walk:5.1,run:10.2,fly:108,fast:164,initial:55,floor:2.5,ceiling:220};
let fastMode=false,joystickId=null;
const liftPointers=new Map();

// Ignore late events when switching modes in the middle of a touch gesture.
function releaseMotion(){
  Touch18.reset();Garage.freeze();
  flightState.velocity.set(0,0,0);flightState.speed=flightState.bank=0;
  keys.clear();drag=null;motion.velocity.set(0,0,0);motion.turn=0;motion.shift=0;step=0;walkSpeed=headBob=0;ride.speed=ride.steer=0;joyX=joyY=0;joystickId=null;
  liftPointers.clear();
  $('stick').style.transform='';
  for(const id of ['ascend','descend'])$(id).classList.remove('held');
}
function fastTravel(){
  return (fastMode||keys.has('ShiftLeft')||keys.has('ShiftRight'));
}
function syncMotion(){
  const air=hero.alt>0;
  $('droneBtn').setAttribute('aria-pressed',String(air));
  $('droneLabel').textContent=air?'降落':'飞行';
  $('boostBtn').setAttribute('aria-pressed',String(!!fastMode));
  $('boostLabel').textContent=fastMode===2?'急速':fastMode?'加速':'常速';
  $('flightPad').hidden=!air;
  $('play').classList.toggle('airborne',air);
}
function toggleFast(){
  if(activePage||!started)return;
  fastMode=(Number(fastMode)+1)%3;syncMotion();
  if(Garage.active){toast($('boostLabel').textContent+' · '+Math.round(driveGears[fastMode].limit*3.6)+' 公里/时');return}
  toast(fastMode===2?'急速 · 再按 X 恢复常速':fastMode?'持续加速已开启':'已恢复常速');
}
function bindFlightPad(){
  for(const [id,dir] of [['descend',-1],['ascend',1]]){
    const button=$(id);
    button.onpointerdown=e=>{
      if(!started||activePage||!hero.alt)return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      liftPointers.set(e.pointerId,dir);button.classList.add('held');
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      liftPointers.delete(e.pointerId);
      if(![...liftPointers.values()].includes(dir))button.classList.remove('held');
    };
    button.oncontextmenu=e=>e.preventDefault();
  }
}
function liftAxis(){
  let v=Number(keys.has('KeyE'))-Number(keys.has('KeyQ'));
  for(const dir of liftPointers.values())v+=dir;
  return clamp(v,-1,1);
}
function clearLanding(x,z){
  const [edge,front,back]=geo.firstHall.courtLanding;
  if(abs(x)<edge&&z<-front&&z>-back)return false;
  // The light court is enclosed on all four sides, with no confirmed public passage.
  const [w,n,e,s]=geo.lifeCourt.patio;
  if(x>w-.5&&x<e+.5&&z>n-.5&&z<s+.5)return false;
  // Decorated entrances can protrude beyond the pedestrian collision wall.
  // Avoid setting the camera down inside a portal, projecting sill or light.
  const bridge=abs(x-546)<2.45&&abs(z+354)<20;
  return (bridge||flightClearance(x,z)<=cruise.floor)&&!blocked(x,z)&&Crowd.open(x,z);
}
function nearestGround(x,z){
  if(clearLanding(x,z))return {x,z};
  // A bounded search also lets the user stay aloft if a future map has no
  // accessible ground. This exceeds the diagonal of the permitted flight area.
  let best=null,limit=1600;
  function consider(u,v){
    const r=hypot(u-x,v-z);
    if(r>=limit||!clearLanding(u,v))return;
    best={x:u,z:v};limit=r;
  }
  // Reachable stations bound the search, even outside the campus polygon.
  for(const p of stations)consider(p.x,p.z);
  // When flying over a corner of the city, skip empty rings by first projecting
  // onto the campus edge, including the accessible aprons of the two gates.
  let first=Infinity;
  for(const poly of walkAreas){
    if(inside(x,z,poly)){first=0;break}
    for(let i=0;i<poly.length;i++){
      const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length],dx=c-a,dz=d-b;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));
      const u=a+t*dx,v=b+t*dz,r=hypot(u-x,v-z);
      first=min(first,r);
      if(r>=limit)continue;
      for(const k of [.3,1.5,4]){
        const f=k/(hypot(dx,dz)||1);
        consider(u+f*dz,v-f*dx);consider(u-f*dz,v+f*dx);
      }
    }
  }
  for(let r=first+.32;r<limit;r+=r<8?.52:r<35?1.25:3.7){
    const n=clamp(Math.ceil(TAU*r/1.6),18,80);
    for(let j=0;j<n;j++)consider(x+r*cos(j*TAU/n),z+r*sin(j*TAU/n));
  }
  // Each refinement rechecks shorelines, props and structural walls.
  if(best){
    for(let span=3;span>.029;span*=.5){
      const {x:u,z:v}=best;
      for(let i=0;i<8;i++)consider(u+span*cos(i*PI/4),v+span*sin(i*PI/4));
    }
  }
  return best;
}
const flightState={velocity:new V(),bank:0,speed:0,transition:null};
function flightReset(){
  flightState.velocity.set(0,0,0);flightState.speed=flightState.bank=0;flightState.transition=null;
}
function flightControl(dt,forward,across,turn){
  const f=flightState,v=f.velocity;
  if(f.transition){
    const r=f.transition;
    r.t+=dt;
    const u=clamp(r.t/r.duration),p=u*u*(3-2*u);
    if(r.route){
      // Ascend before crossing a rooftop. Descend only above the validated landing.
      const {origin,ground,high,up,glide,down}=r.route;
      const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
      const q=ease((r.t-up)/glide);
      hero.x=mix(origin.x,ground.x,q);hero.z=mix(origin.z,ground.z,q);
      hero.alt=r.t<up?mix(r.from,high,ease(r.t/up)):mix(high,0,ease((r.t-up-glide)/down));
    }else hero.alt=mix(r.from,r.to,p);
    hero.tilt=mix(r.pitch,r.dest,p);
    if(u>=1){
      f.transition=null;hero.alt=r.to;groundView=null;syncMotion();
      if(!r.to){Crowd.arrive();toast('已降落')};
    }
    return;
  }
  const k=(fastMode===2?215:fastTravel()?cruise.fast:cruise.fly)/max(1,hypot(forward,across));
  const a=1-Math.exp(-dt*(forward||across?4.1:7.6));
  v.x=mix(v.x,k*(sin(hero.yaw)*forward+cos(hero.yaw)*across),a);
  v.z=mix(v.z,k*(-cos(hero.yaw)*forward+sin(hero.yaw)*across),a);
  v.y=T.MathUtils.damp(v.y,liftAxis()*(fastMode===2?125:fastTravel()?92:64),6.5,dt);
  f.speed=hypot(v.x,v.z);
  f.bank=T.MathUtils.damp(f.bank,-.078*clamp(across+.75*turn,-1,1)*clamp(f.speed/24),5,dt);
  flyStep(v.x*dt,v.z*dt,dt);
}
function drone(){
  if(Garage.guard())return;
  if(!started||activePage||flightState.transition||motion.lift||motion.vy)return;
  CampusNav.stop();
  stopRide();releaseMotion();resetMovement();leavePreview();groundView=null;
  if(hero.alt){
    const ground=nearestGround(hero.x,hero.z);
    if(!ground){toast('这里没有可落脚的空地，请飞回校园。');return}
    const distance=hypot(ground.x-hero.x,ground.z-hero.z);
    const origin={x:hero.x,z:hero.z};
    let high=hero.alt;
    const count=Math.ceil(distance/.22);
    for(let i=1;i<=count;i++){
      high=max(high,flightClearance(mix(hero.x,ground.x,i/count),mix(hero.z,ground.z,i/count))+.55);
    }
    if(high>cruise.ceiling){toast('上方有遮挡，请先飞回开阔位置');return}
    const up=high>hero.alt?max(.22,(high-hero.alt)/47):0;
    const glide=max(.24,distance/47),down=max(.38,high/52);
    Object.assign(hero,{eye:1.72,fov:61});
    flightState.transition={t:0,from:hero.alt,to:0,pitch:hero.tilt,dest:0,duration:down};
    if(distance>0)Object.assign(flightState.transition,{duration:up+glide+down,route:{origin,ground,high,up,glide,down}});
    toast(distance>.5?'正降落到附近空地 · 平移 '+Math.ceil(distance)+' 米':'正在降落');
  }else{
    const height=max(cruise.initial,flightClearance(hero.x,hero.z));
    if(!(height<=cruise.ceiling)){toast('上方有遮挡，请从开阔处起飞。');return}
    if(flightClearance(hero.x,hero.z)>cruise.floor){toast('上方有屋顶或挑檐，请移到开阔处起飞');return}
    const base=max(.01,elevation());
    flightState.transition={t:0,from:base,to:height,pitch:hero.tilt,dest:-.68,duration:1.08};
    Object.assign(hero,{alt:base,eye:1.72,fov:58});
    toast('自由飞行 · Q 下降，E 上升，B 降落');
  }
  syncMotion();prevMap=0;
}
function flyStep(dx,dz,dt){
  const startX=hero.x,startZ=hero.z;
  const x=clamp(startX+dx,-210,1154),z=clamp(startZ+dz,-722,158);
  const length=hypot(x-startX,z-startZ);
  const lift=flightState.velocity.y*dt;
  let floorHeight=max(cruise.floor,flightClearance(startX,startZ));
  if(length){
    // Sweep the whole step even on slow frames. Look-ahead eases the ascent,
    // while the sweep protects against eaves and narrow roof sections.
    const n=Math.ceil(length/.17);
    for(let j=1;j<=n;j++){
      const u=mix(startX,x,j/n),v=mix(startZ,z,j/n);
      const required=flightClearance(u,v);
      if(!(required<=cruise.ceiling))break;
      if(required>hero.alt+.001){floorHeight=max(floorHeight,required);break;}
      floorHeight=max(floorHeight,required);
      hero.x=u;hero.z=v;
    }
    for(let d=1;d<=(fastMode===2?215:180);d+=1){
      const u=clamp(x+(x-startX)*d/length,-210,1154),v=clamp(z+(z-startZ)*d/length,-722,158);
      const required=flightClearance(u,v);
      if(required<=cruise.ceiling)floorHeight=max(floorHeight,required-max(0,d-2)*(fastMode===2?.47:fastTravel()?.62:.92));
    }
  }
  const ceiling=hero.alt+dt*122;
  if(floorHeight>ceiling){
    // Never tunnel through a high edge when turning at full speed.
    if(flightClearance(hero.x,hero.z)>ceiling||flightClearance(startX,startZ)>ceiling){
      hero.x=startX;hero.z=startZ;
    }
    floorHeight=ceiling;
  }
  hero.alt=clamp(hero.alt+min(dt*122,lift),floorHeight,cruise.ceiling);
  step=0;
}

;

'use strict';
// Visits are independent of the optional photo roll. Aerial passes do not count.
const trailKey='shipai-walk-visits-v1';
const stopsOnFoot=stations.map(({name,x,z,i})=>({name,x,z,i}));
stopsOnFoot.push({name:'二课',x:-74.5,z:-178.7,i:28});
const extraStops=[0,12,13,14,15,16,23,26,28,29,32,33,41,42,51,53,54,56,57,58,59,60,61,64,65];
for(const field of extraStops.slice(1)){
  const {title:name,pose:[x,,z]}=fieldViews[field];
  stopsOnFoot.push({name,x,z,i:stopsOnFoot.length,field});
}
const visited=new Set();
let cameraOpen=false,here=null,quietView=false;
const bearingNames=['北','东北','东','东南','南','西南','西','西北'];

function readVisits(){
  try{
    const data=JSON.parse(localStorage.getItem(trailKey)||'[]');
    if(Array.isArray(data))for(const i of data)if(Number.isInteger(i)&&stopsOnFoot[i])visited.add(i);
  }catch{/* Private browsing may not provide persistent storage. */}
}
function discover(place){
  if(visited.has(place.i))return;
  visited.add(place.i);
  try{localStorage.setItem(trailKey,JSON.stringify([...visited]))}catch{/* Keep session visits. */}
  if(quietView||cameraOpen||fieldFocus)return;
  const label=$('arrival');
  label.textContent=visited.size===stopsOnFoot.length?'已走遍 '+stopsOnFoot.length+' 处校园地标':'足迹已记录';
  label.getAnimations().forEach(a=>a.cancel());
  label.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,offset:.15},{opacity:1,offset:.73},{opacity:0}],2600);
}
function districtName(x,z){
  if(x> -132&&x< -115&&z> -92.5&&z< -14)return '生科院西侧';
  if(x>= -115&&x< -43&&z>= -88&&z< -12)return z< -75?'生科院北翼':z> -29?'生科院南翼':'生命科学学院';
  if(hypot(x-313,z+322.5)<26.5)return courtyardHeight(x,z)>2.92?'圆剧场上环':'文化广场圆剧场';
  if(x>323&&x<392&&z>-270&&z<-242)return '陶园北门';
  if(x>309&&x<334&&z>-241&&z<-174){
    if(z< -227)return '陶园西北侧门';
    if(z< -222)return '陶园玻璃电梯';
    return z> -194?'陶园取餐台':'陶园西门';
  }
  if(hypot(x-401,z+288)<8.4)return '紫荆路花坛';
  if(x>554&&x<649&&z>-315&&z<-288)return '沁园花径';
  if(x>457&&x<540&&z<-369&&z>-392)return '湖畔红砖路';
  if(x>533&&x<554&&z>-293&&z<-271)return '沁园西口';
  if(x>427&&x<546&&z<-255&&z>-289)return '紫荆路商铺';
  if(x>291&&x<337&&z>-10&&z<22)return '青松路研究中心';
  if(x>157&&x<166&&z<=-24&&z>=-45.5)return '数科院门厅';
  if(x>131&&x<166&&z<-45.5&&z>-70)return '数科院后院';
  if(x>572&&x<631&&z<-98&&z>-152)return '未来科技研究院';
  if(x>207&&x<310&&z<-111&&z>-238)return z<-198?'砺儒楼北廊':z<-162?'砺儒楼中庭':'砺儒楼南庭';
  if(x>108&&x<131&&z<-27&&z>-85)return '光电林荫巷';
  if(x>331&&x<402&&z<-116&&z>-150)return '松下小径';
  if(x>331&&x<372&&z>=-47&&z<-13)return z<-36?'涂鸦小径':'三教岔路';
  if(x>335&&x<407&&z>-81&&z<-50)return '教信院南侧';
  if(x>-170&&x<-109&&z>-319&&z<-255)return '马院';
  if(x>-170&&x<-112&&z>=-255&&z<-180)return '美术楼附近';
  if(x>395&&x<669&&z<-402)return '中区教工住宅';
  if(x>403&&x<429&&z>102)return '南门';
  if(x>421&&x<537&&z>-63)return '南区运动场';
  if(x>214&&x<349&&z>-368&&z<-296)return '文化广场';
  if(x>563&&x<614&&z>-366&&z<-335)return '荷塘折桥';
  if(x>-172&&x<-30&&z<-389)return '西区宿舍';
  // Rotate into the hall's local footprint so its terrace and the pool have distinct names.
  if(x>162&&x<258&&z<-382&&z>-448){
    const u=(x-222.71)*.99696-(z+416.29)*.07792;
    const v=(z+416.29)*.99696+(x-222.71)*.07792;
    if(u>-56&&u<33&&v>-25.2&&v<29.5)return '手球馆';
  }
  if(x>33&&x<264&&z<-405)return x<158?'西区运动场':'游泳中心';
  if(abs(x)<47&&z>-243&&z< -176)return '北座花园';
  if(x<-105)return z<-448?'西区宿舍':z<-318?'玉兰西路':z<-232?'紫荆西路':'美术楼附近';
  if(x<92)return z<-390?'西区运动场':z<-317?'玉兰路':z<-231?'图书馆周边':z<-178?'二课附近':z<-93?'一课南北座':'正门中轴';
  if(x>683)return '东区';
  if(z<-410)return '北区';
  if(z<-316)return x>400?'湖畔':'玉兰中路';
  if(z<-238)return '紫荆中路';
  return z<-117?'教学区':'南区';
}
function updateWalk(){
  let nearest=null,d=Infinity;
  for(const place of stopsOnFoot){
    const r=hypot(hero.x-place.x,hero.z-place.z);
    if(r<d){nearest=place;d=r}
  }
  // The west entrance is also an arrival at the same Qinyuan stop (slot 30).
  const west=hypot(hero.x-541,hero.z+283.63)<11;
  here=west?stopsOnFoot[29]:(d<=14?nearest:null);
  if(here&&!hero.alt)discover(here);
  const inHall=hero.x>157&&hero.x<166&&hero.z<-23.4&&hero.z>=-45.5&&!hero.alt;
  const loc=fieldFocus?.title||(hero.x< -158.39&&hero.x> -162.62&&hero.z> -355.4&&hero.z< -352.8?'西六楼梯':'')||(abs(hero.x+156.2)<2.2&&hero.z>-364.4&&hero.z<-352.8?'西六门厅':'')||(west?'沁园西口':inHall?'数科院门厅':here?.name||districtName(hero.x,hero.z));
  if($('where').textContent!==loc)$('where').textContent=loc;
  const direction=bearingNames[(Math.round(hero.yaw*4/PI)%8+8)%8];
  const state=direction+(hero.alt?'　'+Math.round(hero.alt)+' m':'');
  if($('bearing').textContent!==state)$('bearing').textContent=state;
  $('north').style.transform='rotate('+(-hero.yaw)+'rad)';
}
function toggleQuiet(){
  quietView=!quietView;
  $('play').classList.toggle('quiet',quietView);
  if(quietView)$('toast').hidden=true;
}
let parkTilt=0;
function setCamera(open){
  if(open&&Garage.guard())return;
  if(open)CampusNav.stop();
  if(open!==cameraOpen){
    $('toast').hidden=true;releaseMotion();
    if(ride.active&&open)parkTilt=hero.tilt;
    if(ride.active&&!open){hero.yaw=ride.heading;ride.look=0;hero.tilt=parkTilt}
    if(!open&&!fieldFocus)hero.fov=63;
  }
  cameraOpen=open;
  if(quietView)toggleQuiet();
  $('play').classList.toggle('photograph',open);
  $('cameraMode').setAttribute('aria-pressed',String(open));
  $('cameraLabel').textContent=open?'收起':'相机';
  if(open&&here&&here.i<stations.length&&!fieldFocus&&here.i!==current)assignGoal(here.i);
  if(open)$('arrival').getAnimations().forEach(a=>a.cancel());
  if(started){prevMap=-1;drawPlayer(0)}
  prevMap=-1;
}
function startWalk(){
  initAudio();
  setCamera(false);
  travel(0,false);
  // A level sightline through the pedestrian lane. Do not zoom to a photo goal on entry.
  Object.assign(hero,{x:-196,z:-376.18,yaw:PI/2,tilt:.012,fov:63,eye:1.72,alt:0});
  syncMotion();drawPlayer();
  showHints();
}
function quickShot(){
  if(!cameraOpen){setCamera(true);return}
  if(quietView)toggleQuiet();
  shutter();
}

;

'use strict';
const ride={active:false,speed:0,steer:0,heading:0,look:0};
let rideNotice=-Infinity;

function stopRide(){
  ride.active=false;
  ride.speed=ride.steer=ride.look=0;
}

// Only the continuous main deck crosses the lake. Keep wheel and handlebar clearance.
const archLane10=(x,z)=>abs(x-546)<2.13&&abs(z+354)<21.1;
function rideTerrain(x,z){
  if(x>670.34&&x<689.66&&z> -266.56&&z< -232.44)return false;
  if(abs(z+354)<22.32&&abs(x-546)<2.73)return abs(x-546)<2.13;
  if(abs(x-313)<35&&abs(z+322.5)<35&&groundHeight(x,z)>.18)return false;
  if(stairSurface(x,z)>.10||abs(x+156.2)<2.2&&z>-366.55&&z<-352.7)return false;
  const hall=geo.firstHall;
  if(abs(x)<hall.hallWidth&&-z>hall.southDeckEnd&&-z<hall.northDeckStart)return false;
  if(onBoardwalk(x,z)||bridgeRamp(x,z)>0||onWater(x,z))return false;
  if(abs(z+354)<23.7&&abs(x-546)<2.13)return true;
  const y=groundHeight(x,z);
  return [[.55,0],[-.55,0],[0,.55],[0,-.55]].every(
    ([dx,dz])=>abs(groundHeight(x+dx,z+dz)-y)<.13);
}

function rideClear(x,z,heading){
  const sx=sin(heading),sz=-cos(heading);
  // Axles at +.586 and -.565, with a .337 m radius. Include both tyre edges.
  const base=groundHeight(x,z);
  for(const d of [0,.32,-.32,.65,-.63]){
    const u=x+sx*d,v=z+sz*d;
    const onArch=archLane10(u,v)&&archLane10(x,z);
    if(blocked(u,v)||(!onArch&&abs(groundHeight(u,v)-base)>.125)||stairSurface(u,v)>.10||residenceGate.blocks(u,v))return false;
  }
  return Crowd.open(x,z,true,heading);
}

function toggleRide(){
  if(Garage.guard())return;
  if(!started||activePage||hero.alt||watching)return;
  if(motion.lift>0||motion.vy)return;
  CampusNav.stop();
  if(ride.active){
    hero.yaw=ride.heading+ride.look;
    stopRide();releaseMotion();toast('已下车');
    return;
  }
  if(!rideTerrain(hero.x,hero.z)||!rideClear(hero.x,hero.z,hero.yaw)){
    toast('请走到平坦开阔的路面再上车');
    return;
  }
  if(cameraOpen)setCamera(false);
  leavePreview();
  releaseMotion();
  ride.active=true;ride.heading=hero.yaw;
  hero.fov=63;hero.tilt=clamp(hero.tilt,-.3,.3);
  toast(touchDevice18.matches?'左手转向 · 右手按住前进或刹车':'已上车 · 蓝色校园车');
}

function stepRide(dt,throttle,steer){
  // Fixed maximum step also makes analog braking frame-rate independent.
  while(dt>1e-8){
    const t=min(ride.speed>8.2?1/180:1/90,dt);bikeTick(t,throttle,steer);dt-=t;
  }
}
function bikeTick(dt,throttle,steer){
  const coast=1.55+.16*ride.speed;
  const limit=fastMode===2?20.2:fastTravel()?15.4:10.6;
  if(ride.speed>limit)ride.speed=max(limit,ride.speed-10*dt);
  if(throttle>0)ride.speed=min(max(ride.speed,limit),ride.speed+(fastMode===2?10.8:fastTravel()?8.5:6.3)*throttle*dt);
  else ride.speed=max(0,ride.speed-mix(coast,fastMode===2?25:16.2,clamp(-throttle))*dt);
  ride.steer=mix(ride.steer,steer,1-Math.exp(-dt*14));
  const turnRate=mix(1.72,.58,clamp(ride.speed/8.2));
  const substeps=max(1,Math.ceil(ride.speed*dt/.17));
  const turn=ride.steer*turnRate*dt/substeps;
  const ds=ride.speed*dt/substeps;
  for(let i=0;i<substeps;i++){
    const heading=ride.heading+turn,direction=ride.heading+turn*.5;
    const x=hero.x+sin(direction)*ds,z=hero.z-cos(direction)*ds;
    if(rideClear(x,z,heading)&&rideTerrain(x,z)){
      hero.x=x;hero.z=z;ride.heading=heading;
    }else{
      // A stopped rider can turn away from an obstacle and set off again.
      if(rideClear(hero.x,hero.z,heading))ride.heading=heading;
      if(ride.speed>0&&playingTime-rideNotice>2.6){
        toast('前方无法骑行 · 转向绕过或按 Y 下车');
        rideNotice=playingTime;
      }
      ride.speed=0;
      break;
    }
  }
  if(!drag&&performance.now()>motion.lookUntil)ride.look=T.MathUtils.damp(ride.look,0,4.2,dt);
  hero.yaw=ride.heading+ride.look;
}

function updateRideView(dt){ RideView.update(dt); }

;

/* Blue campus bicycle, from the internal standalone preview. */
const RideView = (() => {
  let bike,handlebar,phase=0;
  const coarse=matchMedia('(pointer: coarse)');
  const vector = ([x, y, z]) => new T.Vector3(x, y, z);
  const material = (color, roughness, metalness = 0) => new T.MeshStandardMaterial({color, roughness, metalness});

  function buildBike() {
    bike = new T.Group();
    handlebar = new T.Group();
    bike.add(handlebar);
    const paint = material(0x168ee4, .40, .10);
    const steel = material(0xc2cbc8, .28, .45);
    const rubber = material(0x161d24, .84);
    const casing = material(0x232e39, .63);
    const brass = material(0xe4b765, .32, .32);

    function part(geometry, surface, point) {
      const mesh = new T.Mesh(geometry, surface);
      if (point) mesh.position.copy(vector(point));
      handlebar.add(mesh);
      return mesh;
    }
    function tube(points, width, surface) {
      const curve = new T.CatmullRomCurve3(points.map(vector));
      return part(new T.TubeGeometry(curve, Math.max(8, points.length * 4), width, 8, false), surface);
    }
    function cap(point, radius, surface) {
      return part(new T.SphereGeometry(radius, 10, 6), surface, point);
    }
    tube([[0,-.63,.11],[0,-.34,.047],[0,-.139,-.024]], .057, paint);
    tube([[0,-.23,-.003],[0,-.126,-.054],[0,-.042,-.069]], .036, casing);
    tube([[-.34,.01,.095],[-.23,0,.022],[-.13,-.032,-.042],[0,-.043,-.069],
          [.13,-.032,-.042],[.23,0,.022],[.34,.01,.095]], .017, casing);
    part(new T.BoxGeometry(.085,.054,.076), casing, [0,-.04,-.063]);
    part(new T.CylinderGeometry(.023,.023,.006,16), paint, [0,-.01,-.063]);

    for (const side of [-1,1]) {
      tube([[side*.208,-.004,.008],[side*.271,.007,.054],[side*.347,.012,.103]], .023, rubber);
      cap([side*.347,.012,.103], .023, casing);
      for (let rib = 0; rib < 5; rib++) {
        const center = side*(.231 + rib*.023);
        const ring = part(new T.TorusGeometry(.0225,.00165,5,12), casing,
          [center,.001+rib*.002,.025+rib*.016]);
        ring.rotation.y = side*.99;
      }
      part(new T.BoxGeometry(.057,.032,.04), casing, [side*.182,-.008,-.017]);
      tube([[side*.167,-.008,-.041],[side*.21,-.011,-.071],[side*.272,-.007,-.04],
            [side*.309,.002,-.002]], .009, steel);
      cap([side*.309,.002,-.002], .009, steel);
      tube([[side*.166,-.017,-.037],[side*.10,-.042,-.18],[side*.038,-.192,-.164],
            [side*.016,-.388,-.076]], .0044, rubber);
    }
    const dome = cap([.112,.016,-.048], .029, brass);
    dome.scale.y = .64;
    part(new T.CylinderGeometry(.029,.029,.008,16), casing, [.112,.013,-.048]);
    tube([[.112,.017,-.019],[.113,.016,.008],[.129,.019,.019]], .005, brass);
    // The molded basket flares toward its opening and sits ahead of the steering column.
    const rim = [[-.202,-.186,-.115],[-.234,-.186,-.155],[-.234,-.186,-.385],
      [-.198,-.186,-.424],[.198,-.186,-.424],[.234,-.186,-.385],
      [.234,-.186,-.155],[.202,-.186,-.115]];
    const base = rim.map(([x,,z]) => [x*.81,-.326,-.27+(z+.27)*.77]);
    const shell = new T.BufferGeometry();
    const wall = paint.clone();
    wall.side = T.DoubleSide;
    const panels = [];
    for (let i = 0; i < rim.length; i++) {
      const j = (i+1)%rim.length;
      panels.push(...rim[i],...base[i],...rim[j],...rim[j],...base[i],...base[j]);
      tube([rim[i],rim[j]], .011, paint);
      tube([base[i],base[j]], .009, paint);
    }
    shell.setAttribute('position',new T.Float32BufferAttribute(panels,3));
    shell.computeVertexNormals();
    part(shell, wall);
    part(new T.BoxGeometry(.325,.014,.22), paint, [0,-.326,-.27]);
    for (let i = -4; i <= 4; i++) {
      const x = i*.032;
      tube([[x,-.316,-.359],[x,-.316,-.181]], .004, paint);
    }
    for (const side of [-1,1]) {
      tube([[side*.052,-.276,-.022],[side*.101,-.325,-.16],
            [side*.122,-.335,-.278]], .011, casing);
    }
    bike.traverse(part => part.layers.set(3));
    camera.layers.enable(3);
    bike.visible = false;
    scene.add(bike);
  }


  function init(){
    buildBike();
    $('rideKeys').textContent=coarse.matches?'上推前进 · 左右转向 · 下拉刹车':'W 踩踏 · A / D 转向 · S 刹车';
    $('rideBtn').onclick=toggleRide;
  }
  function update(dt){
    if(!bike)return;
    const show=ride.active && started && !watching && !hero.alt && !cameraOpen;
    const open=show && !quietView;
    if($('rideDetails').hidden===open)$('rideDetails').hidden=!open;
    $('play').classList.toggle('biking',show);
    if($('rideBtn').getAttribute('aria-pressed')!==String(show)){
      $('rideBtn').setAttribute('aria-pressed',String(show));
      $('rideLabel').textContent=show?'下车':'骑车';
    }
    const first=WalkCam.distance<.68;
    bike.visible=first && started && !hero.alt && !cameraOpen && !watching && WalkCam.mount>.002;
    if(!show&&!bike.visible)return;
    const display=String(Math.round(ride.speed*3.6));
    if($('rideSpeed').value!==display)$('rideSpeed').value=display;
    if(!bike.visible)return;
    const narrow=Math.max(0,.9-camera.aspect),forward=1.11+narrow*.25;
    phase+=dt*ride.speed*2.2;
    const scale=Wardrobe.size;
    bike.scale.setScalar(scale);
    bike.position.set(hero.x+sin(ride.heading)*forward*scale,
      max(campusFloor(hero.x,hero.z)+.72*scale,camera.position.y+scale*(-.431-narrow*.02+min(1,ride.speed/5)*.006*sin(phase)-.22*(1-WalkCam.mount))),
      hero.z-cos(ride.heading)*forward*scale);
    bike.rotation.set(0,-ride.heading,-ride.steer*.031*min(1,ride.speed/3),'YXZ');
    handlebar.rotation.y=-ride.steer*.17;
  }
  return {init,update};
})();
