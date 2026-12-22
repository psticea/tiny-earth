import * as T from 'three'
import { studyLabel } from './facts.ts'
import { language, t } from './language.ts'
import { encounters, homes, type StudySubject } from './world.ts'
import type { populate } from './props.ts'

const subjects=[...encounters,...homes]
const approachRange=1.65, leaveRange=2.1

export function studyBook(canvas:HTMLCanvasElement,camera:T.Camera,props:ReturnType<typeof populate>,
  playerHit:(x:number,y:number)=>boolean) {
  const button=document.querySelector<HTMLButtonElement>('#study-book')!
  const panel=document.querySelector<HTMLElement>('#options')!
  const controls=[...document.querySelectorAll<HTMLElement>('#settings,#globe,.stick')]
  const seen=new Set<StudySubject>()
  const point=new T.Vector3()
  const projection=new T.Matrix4(), part=new T.Matrix4()
  const bounds=new T.Box3()
  let current:StudySubject | undefined
  let revealedAt=0, until=0, nextCheck=0

  function hide() {
    if (!current) return
    current=undefined
    button.hidden=true
  }
  function dismiss() {
    hide()
    // Don't queue another cue for a neighbor passed on the way to this subject.
    for (const site of subjects) {
      const target=props.studyTarget(site)
      if (target?.anchor.visible && rangeTo(target.anchor)<=approachRange) seen.add(site)
    }
  }
  function reveal(site:StudySubject) {
    seen.add(site)
    current=site
    revealedAt=performance.now()
    until=revealedAt+3600
    button.setAttribute('aria-label',`${t('openBook')}: ${studyLabel(site,language)[0]}`)
  }

  function inSight(site:StudySubject,anchor:T.Group,width:number,height:number) {
    point.set(0,.5,0).applyMatrix4(anchor.matrixWorld).project(camera)
    if (Math.abs(point.x)>1 || Math.abs(point.y)>1) return false
    const x=(1+point.x)*width/2,y=(1-point.y)*height/2
    return !playerHit(x,y) && props.hit(camera,canvas,x,y).study===site
  }

  function rangeTo(anchor:T.Group) {
    return point.setFromMatrixPosition(anchor.matrixWorld).distanceTo(props.contact.position)
  }
  function approach(width:number,height:number) {
    let nearest:StudySubject | undefined
    let distance=Infinity
    for (const site of subjects) {
      const target=props.studyTarget(site)
      if (!target) continue
      const {anchor}=target
      const range=rangeTo(anchor)
      // Leave a little room to turn or back up without prompting again.
      if (range>leaveRange) seen.delete(site)
      if (!anchor.visible || range>approachRange || seen.has(site) || !inSight(site,anchor,width,height)) continue
      // Don't queue extra reminders for a cluster of discoveries.
      seen.add(site)
      if (range>distance) continue
      nearest=site
      distance=range
    }
    if (nearest) reveal(nearest)
  }

  function overlapsControl(x:number,y:number) {
    return controls.some(control=>{
      const rect=control.getBoundingClientRect()
      return rect.width && x>rect.left-24 && x<rect.right+24 && y>rect.top-24 && y<rect.bottom+24
    })
  }

  function update(following:boolean) {
    if (!following || !panel.hidden) return hide()
    const now=performance.now()
    if (!current && now<nextCheck) return
    const width=canvas.clientWidth,height=canvas.clientHeight
    if (now>=nextCheck) {
      nextCheck=now+200
      if (!current) approach(width,height)
      else {
        const target=props.studyTarget(current)
        if (!target || !inSight(current,target.anchor,width,height)) return hide()
      }
    }
    if (!current) return
    const target=props.studyTarget(current)
    if (!target?.anchor.visible) return hide()
    // Let children watch first, even if they take a long time to roll to a stop.
    if (rangeTo(target.anchor)<=leaveRange) until=Math.max(until,now+400)
    if (now>=until) return hide()
    const opacity=1-.22*T.MathUtils.smoothstep(now-revealedAt,3200,3600)

    // Project the same solid parts as the study model, not spray, shadows or sparkles.
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    bounds.makeEmpty()
    target.model.traverseVisible(mesh=>{
      if (!(mesh instanceof T.Mesh) || mesh instanceof T.InstancedMesh || !mesh.geometry.attributes.color) return
      part.multiplyMatrices(projection,mesh.matrixWorld)
      for (let i=0;i<mesh.geometry.attributes.position.count;i++) {
        bounds.expandByPoint(mesh.getVertexPosition(i,point).applyMatrix4(part))
      }
    })
    if (bounds.max.x < -1 || bounds.min.x>1 || bounds.max.y < -1 || bounds.min.y>1) return hide()
    // A sliding or diving animal still owns its original padded tap target.
    if (!('city' in current)) {
      for (const lift of [1/8,7/8]) {
        point.set(0,lift,0).applyMatrix4(target.anchor.matrixWorld).project(camera)
        bounds.min.x=Math.min(bounds.min.x,point.x-44/width)
        bounds.max.x=Math.max(bounds.max.x,point.x+44/width)
        bounds.min.y=Math.min(bounds.min.y,point.y-44/height)
        bounds.max.y=Math.max(bounds.max.y,point.y+44/height)
      }
    }
    const left=(1+bounds.min.x)*width/2,right=(1+bounds.max.x)*width/2
    const top=(1-bounds.max.y)*height/2,bottom=(1-bounds.min.y)*height/2
    const x=T.MathUtils.clamp((left+right)/2,28,width-28)
    const y=(top+bottom)/2
    for (const [cx,cy] of [[x,top-28],[right+28,y],[left-28,y],[x,bottom+28]]) {
      if (cx<28 || cx>width-28 || cy<28 || cy>height-28 || playerHit(cx,cy) || overlapsControl(cx,cy)) continue
      button.style.transform=`translate(${Math.round(cx)}px,${Math.round(cy)}px)`
      button.style.opacity=String(opacity*Math.min(1,(until-now)/400))
      button.hidden=false
      return
    }
    hide()
  }
  return {button,update,reveal,dismiss,get current(){return current}}
}
