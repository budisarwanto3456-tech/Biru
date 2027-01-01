import type {ReactNode} from 'react';

// Decorative, lightweight gradient silhouettes: no external assets or icon font.
const shapes:Record<string,ReactNode>={
 ocean:<><span className="art-card idea-back"/><span className="art-card idea-front"><i/><i/><i/></span><span className="art-bubble"><i/><i/><i/></span><span className="art-spark spark-one"/><span className="art-spark spark-two"/></>,
 indigo:<><span className="art-card journal-back"/><span className="art-card journal"><i/><i/><i/><b/><b/><b/></span><span className="art-pencil"/><span className="art-spark spark-two"/></>,
 teal:<><span className="art-card calendar-back"/><span className="art-card calendar"><b/><b/><div className="art-calendar-grid">{Array.from({length:9},(_,i)=><i key={i}/>)}</div></span><span className="art-check"><i/></span></>,
 plum:<><span className="art-folder-back"/><span className="art-card saved-sheet"><i/><i/><i/></span><span className="art-folder-front"/><span className="art-ribbon"/><span className="art-spark spark-two"/></>,
 sky:<><span className="art-orbit"/><span className="art-open-book"><i className="book-left"/><i className="book-right"/><b className="book-spine"/></span><span className="art-stem"/><span className="art-leaf leaf-left"/><span className="art-leaf leaf-right"/><span className="art-spark spark-two"/></>,
};
export default function HomeBannerArt({theme}:{theme:string}){
 return <div className="banner-illustration" aria-hidden="true"><span className="art-halo"/><div className="banner-illustration-shapes">{shapes[theme]}</div></div>
}
