import test from 'node:test';
import assert from 'node:assert/strict';
import { transformSync } from '@babel/core';
import localizedUi from '../../Frondend/localized-ui-plugin.js';
import { translatePublicData, translateText } from '../data/languages.js';
import { contentSchemas } from '../validators/admin.validator.js';
import { BlogPost } from '../models/platform.models.js';
import { Course } from '../models/index.js';
import { initialBlogExamples } from '../data/blogExamples.js';

test('database content uses explicit variants without changing the source or technical and personal data', () => {
  const source = {title:'Titre inédit',body:'Texte original',name:'Contact',author:'Accueil',id:'Accueil',status:'new',imageUrl:'/fr/image.png',translations:{en:{title:'A custom title',body:'Custom body'},ar:{title:'عنوان جديد',body:'محتوى جديد'}}};
  const original=structuredClone(source);
  assert.equal(translatePublicData(source,'en').title,'A custom title');
  assert.equal(translatePublicData(source,'ar').body,'محتوى جديد');
  assert.equal(translatePublicData(source,'fr').title,'Titre inédit');
  assert.equal(translatePublicData(source,'en').name,'Contact');
  assert.equal(translatePublicData(source,'ar').author,'Accueil');
  assert.equal(translatePublicData(source,'en').id,'Accueil');
  assert.equal(translatePublicData(source,'ar').status,'new');
  assert.equal(translatePublicData(source,'en').imageUrl,'/fr/image.png');
  assert.equal(translatePublicData({...source,translations:{en:{title:''}}},'en').title,'Titre inédit');
  assert.deepEqual(source,original);
});
test('translations are validated and persisted by content and course schemas', async () => {
  const fields={title:'Mon article',translations:{en:{title:'My article'},ar:{title:'مقالي'}}};
  const parsed=contentSchemas.blog.parse(fields);
  const blog=new BlogPost(parsed);
  await blog.validate();
  assert.equal(blog.toObject().translations.en.title,'My article');
  assert.ok(Course.schema.path('translations'));
  assert.equal(contentSchemas.blog.safeParse({...fields,translations:{en:{published:true}}}).success,false);
  assert.equal(contentSchemas.blog.safeParse({...fields,translations:{de:{title:'Test'}}}).success,false);
  assert.equal(contentSchemas.blog.safeParse({...fields,translations:{en:{title:'x'.repeat(201)}}}).success,false);
  assert.equal(contentSchemas.blog.partial().parse({translations:{en:{body:'Updated'}}}).translations.en.body,'Updated');
});
test('all example blog titles and bodies translate into English and Arabic', () => {
  for(const article of initialBlogExamples) for(const language of ['en','ar']) {
    const result=translatePublicData(article,language);
    assert.notEqual(result.title,article.title);
    assert.notEqual(result.description,article.description);
    assert.notEqual(result.body,article.body);
    assert.match(result.body,language==='en'?/Example article/:/مقال تجريبي/);
  }
  assert.equal(translateText(' Enregistrer ','en'),' Save ');
  assert.equal(translateText('Titre inconnu','en'),'Titre inconnu');
});
test('UI transformation preserves structural children, identifiers, form values and handlers', () => {
  const code=transformSync(`function App(){return <Routes>{routes.map(route=><Route key={route.id} element={<p>{route.title}</p>}/>)}</Routes>} function Form(){return <label>Enregistrer<input value={name} placeholder="Nom" onChange={change}/>{user.name}{field.label}</label>}`,{filename:'Frondend/src/Test.jsx',plugins:[localizedUi],parserOpts:{plugins:['jsx']},configFile:false,babelrc:false}).code;
  assert.match(code,/<Routes>\{routes.map/);
  assert.match(code,/value=\{name\}/);
  assert.match(code,/onChange=\{change\}/);
  assert.match(code,/\{user.name\}/);
  assert.match(code,/value=\{field.label\}/);
  assert.match(code,/value=\{"Enregistrer"\}/);
});
